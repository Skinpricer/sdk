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

function concat(parts: Uint8Array[]): Uint8Array {
  if (parts.length === 1) return parts[0] as Uint8Array;
  const out = new Uint8Array(
    parts.reduce((size, part) => size + part.length, 0),
  );
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

const utf8 = new TextDecoder("utf-8", { ignoreBOM: true });

interface LineState {
  /** The bytes after the last newline, carried into the next member. */
  rest: Uint8Array[];
  /** Whether text was decoded already, so a byte order mark is not leading. */
  started: boolean;
}

function decode(bytes: Uint8Array, state: LineState): string {
  const text = utf8.decode(bytes);
  if (state.started) return text;
  state.started = true;
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** Parses each complete line of the stream, holding one chunk at a time. */
async function parseLines<T>(
  stream: ReadableStream<Uint8Array>,
  parse: (line: string) => T,
  signal: AbortSignal,
  from: LineState,
): Promise<{ rows: T[]; state: LineState }> {
  const reader = stream.getReader();
  const state = { rest: [...from.rest], started: from.started };
  const rows: T[] = [];
  try {
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      const end = value.lastIndexOf(0x0a);
      if (end < 0) {
        state.rest.push(value);
        continue;
      }
      state.rest.push(value.subarray(0, end));
      for (const line of decode(concat(state.rest), state).split("\n"))
        if (line.length > 0) rows.push(parse(line));
      state.rest = end + 1 < value.length ? [value.subarray(end + 1)] : [];
    }
  } catch (error) {
    reader.cancel().catch(() => {});
    throw error;
  }
  signal.throwIfAborted();
  return { rows, state };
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
  let state: LineState = { rest: [], started: false };
  const read = async (stream: ReadableStream<Uint8Array>) => {
    const lines = await parseLines(stream, parse, signal, state);
    for (const row of lines.rows) rows.push(row);
    state = lines.state;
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
  const last = decode(concat(state.rest), state);
  if (last.length > 0) rows.push(parse(last));
  return rows;
}
