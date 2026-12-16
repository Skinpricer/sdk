import { ParseError } from "../errors/network-errors";

export const MAX_FAILED_OPENS = 10;
export const CLOSE_KEY_NOT_ADMITTED = 4003;
export const CLOSE_RESET = 4009;

export function reconnectDelayMs(failures: number): number {
  return Math.min(1000 * 2 ** failures, 30_000);
}

export function parseStreamMessage(data: unknown): unknown {
  try {
    if (typeof data === "string") return JSON.parse(data);
    if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
      return JSON.parse(new TextDecoder().decode(data));
    }
  } catch (cause) {
    throw new ParseError("The stream sent invalid JSON.", { cause });
  }
  throw new ParseError("The stream sent a message that is not text.");
}
