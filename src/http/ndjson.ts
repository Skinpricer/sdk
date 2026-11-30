import { ParseError } from "../errors/network-errors";
import type { ResponseMeta } from "../meta";

const CHUNK_BYTES = 64 * 1024;

const isGzip = (bytes: Uint8Array, at: number) =>
  bytes[at] === 0x1f && bytes[at + 1] === 0x8b && bytes[at + 2] === 8;

/** Streams views of `bytes` without copying them. */
function byteStream(
  bytes: Uint8Array<ArrayBuffer>,
): ReadableStream<Uint8Array<ArrayBuffer>> {
  let at = 0;
  return new ReadableStream({
    pull(controller) {
      if (at >= bytes.length) {
        controller.close();
        return;
      }
      controller.enqueue(bytes.subarray(at, (at += CHUNK_BYTES)));
    },
  });
}

function concat(head: Uint8Array, tail: Uint8Array): Uint8Array {
  const out = new Uint8Array(head.length + tail.length);
  out.set(head);
  out.set(tail, head.length);
  return out;
}

interface Lines<T> {
  rows: T[];
  /** The bytes after the last newline, carried into the next member. */
  rest: Uint8Array;
}

/** Parses each complete line of the stream, holding one chunk at a time. */
async function parseLines<T>(
  stream: ReadableStream<Uint8Array>,
  parse: (line: string) => T,
  signal: AbortSignal,
  rest: Uint8Array,
): Promise<Lines<T>> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  const rows: T[] = [];
  try {
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = rest.length === 0 ? value : concat(rest, value);
      const end = chunk.lastIndexOf(0x0a);
      if (end < 0) {
        rest = chunk;
        continue;
      }
      for (const line of decoder.decode(chunk.subarray(0, end)).split("\n"))
        if (line.length > 0) rows.push(parse(line));
      rest = chunk.subarray(end + 1);
    }
  } catch (error) {
    reader.cancel().catch(() => {});
    throw error;
  }
  signal.throwIfAborted();
  return { rows, rest };
}

/** Reads a gzip (or already decompressed) NDJSON body into its rows. */
export async function readNdjsonRows<T>(
  response: Response,
  meta: ResponseMeta,
  signal: AbortSignal,
  fileName: string,
): Promise<T[]> {
  const parse = (line: string): T => {
    try {
      return JSON.parse(line) as T;
    } catch (cause) {
      throw new ParseError(`Failed to parse a ${fileName} line.`, {
        status: meta.status,
        responseBody: line,
        cause,
        rateLimit: meta.rateLimit,
        requestId: meta.requestId,
      });
    }
  };
  const bytes = new Uint8Array(await response.arrayBuffer());
  const rows: T[] = [];
  let rest: Uint8Array = new Uint8Array(0);
  const read = async (stream: ReadableStream<Uint8Array>) => {
    const lines = await parseLines(stream, parse, signal, rest);
    for (const row of lines.rows) rows.push(row);
    rest = lines.rest;
  };

  if (!isGzip(bytes, 0)) {
    // A fetch that honours Content-Encoding has already decompressed the body.
    await read(byteStream(bytes));
  } else {
    // DecompressionStream rejects data after the first gzip member, so a body
    // of several concatenated members is split at the next header that decodes
    // as a complete member on its own. A member's rows count only once it has.
    for (let start = 0, end = 0; start < bytes.length; start = end) {
      signal.throwIfAborted();
      for (;;) {
        end += 1;
        while (end < bytes.length && !isGzip(bytes, end)) end += 1;
        try {
          await read(
            byteStream(bytes.subarray(start, end)).pipeThrough(
              new DecompressionStream("gzip"),
            ),
          );
          break;
        } catch (error) {
          if (
            error instanceof ParseError ||
            end >= bytes.length ||
            signal.aborted
          )
            throw error;
        }
      }
    }
  }
  if (rest.length > 0) rows.push(parse(new TextDecoder().decode(rest)));
  return rows;
}
