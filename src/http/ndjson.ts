import { ParseError } from "../errors/network-errors";
import type { ResponseMeta } from "../meta";

async function ndjsonText(
  response: Response,
  signal: AbortSignal,
): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  // A fetch that honours Content-Encoding has already decompressed the body.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b)
    return new TextDecoder().decode(bytes);
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"), { signal });
  return new Response(stream).text();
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
