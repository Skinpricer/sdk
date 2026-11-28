import { ParseError } from "../errors/network-errors";
import type { ResponseMeta } from "../meta";

const isGzip = (bytes: Uint8Array, at: number) =>
  bytes[at] === 0x1f && bytes[at + 1] === 0x8b && bytes[at + 2] === 8;

async function gunzip(
  bytes: Uint8Array<ArrayBuffer>,
  signal: AbortSignal,
): Promise<Uint8Array> {
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"), { signal });
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * DecompressionStream rejects data after the first gzip member, so a body of
 * several concatenated members is split at the next header that decodes as a
 * complete member on its own.
 */
async function ndjsonText(
  response: Response,
  signal: AbortSignal,
): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  // A fetch that honours Content-Encoding has already decompressed the body.
  if (!isGzip(bytes, 0)) return new TextDecoder().decode(bytes);
  const decoder = new TextDecoder();
  let text = "";
  let start = 0;
  while (start < bytes.length) {
    let end = start;
    for (;;) {
      end += 1;
      while (end < bytes.length && !isGzip(bytes, end)) end += 1;
      try {
        text += decoder.decode(await gunzip(bytes.slice(start, end), signal), {
          stream: true,
        });
        break;
      } catch (error) {
        if (end >= bytes.length || signal.aborted) throw error;
      }
    }
    start = end;
  }
  return text + decoder.decode();
}

/** Reads a gzip (or already decompressed) NDJSON body into its rows. */
export async function readNdjsonRows<T>(
  response: Response,
  meta: ResponseMeta,
  signal: AbortSignal,
  fileName: string,
): Promise<T[]> {
  const text = await ndjsonText(response, signal);
  const rows: T[] = [];
  for (const line of text.split("\n")) {
    if (line.length === 0) continue;
    try {
      rows.push(JSON.parse(line) as T);
    } catch (cause) {
      throw new ParseError(`Failed to parse a ${fileName} line.`, {
        status: meta.status,
        responseBody: line,
        cause,
        rateLimit: meta.rateLimit,
        requestId: meta.requestId,
      });
    }
  }
  signal.throwIfAborted();
  return rows;
}
