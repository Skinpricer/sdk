import { PermissionError } from "./errors/http-errors";
import { NetworkError, ParseError } from "./errors/network-errors";
import type { WebSocketLike } from "./http/types";
import {
  CLOSE_KEY_NOT_ADMITTED,
  CLOSE_RESET,
  MAX_FAILED_OPENS,
  parseStreamMessage,
  reconnectDelayMs,
} from "./http/websocket";
import type { SalesStreamMessage, SalesStreamParams } from "./types/sales";
import { sleep } from "./utils/sleep";

export interface SalesStreamOptions {
  /** Aborting closes the socket and stops reconnects. */
  signal?: AbortSignal;
  /** Called in receipt order. The stream waits for each handler before advancing. */
  onMessage: (message: SalesStreamMessage) => void | Promise<void>;
}

function parseMessage(data: unknown, game: string): SalesStreamMessage {
  const message = parseStreamMessage(data) as SalesStreamMessage;
  if (message?.game === game) {
    switch (message.type) {
      case "hello":
        if (
          (message.head === null || typeof message.head === "string") &&
          (message.after === null || typeof message.after === "string")
        )
          return message;
        break;
      case "sales":
      case "cursor":
        if (
          typeof message.cursor === "string" &&
          message.cursor &&
          (message.type === "cursor" || Array.isArray(message.sales))
        )
          return message;
        break;
      case "reset":
        return message;
    }
  }
  throw new ParseError("Invalid sales stream message.");
}

// If a handler falls behind, drain a bounded queue and resume from the last cursor.
const MAX_PENDING_MESSAGES = 32;

async function readConnection(
  socket: WebSocketLike,
  { game, after }: SalesStreamParams,
  { signal, onMessage }: SalesStreamOptions,
) {
  const pending: unknown[] = [];
  let opened = false;
  let closed: number | undefined;
  let wake: (() => void) | undefined;
  const stop = () => {
    if (closed === undefined) {
      closed = 1000;
      socket.close(1000);
    }
    wake?.();
  };
  // The ws package needs an error listener. The close event carries the code.
  socket.addEventListener("error", () => {});
  socket.addEventListener("close", ({ code }) => {
    closed = code ?? 1006;
    wake?.();
  });
  socket.addEventListener("message", ({ data }) => {
    if (closed !== undefined) return;
    if (pending.length === MAX_PENDING_MESSAGES) return stop();
    pending.push(data);
    wake?.();
  });
  signal?.addEventListener("abort", stop, { once: true });
  try {
    while (!signal?.aborted) {
      if (!pending.length) {
        if (closed !== undefined) break;
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
        continue;
      }
      const message = parseMessage(pending.shift(), game);
      opened = true;
      const reset = message.type === "reset";
      if (message.type === "hello") {
        // During replay the head can be ahead of sales we haven't processed.
        if (after === undefined && message.after === null)
          after = message.head ?? undefined;
      } else if (!reset) {
        after = message.cursor;
      }
      await onMessage(message);
      if (reset) return { opened, after: undefined, code: CLOSE_RESET };
    }
    return { opened, after, code: closed };
  } finally {
    signal?.removeEventListener("abort", stop);
    stop();
  }
}

export async function streamSales(
  params: SalesStreamParams,
  options: SalesStreamOptions,
  open: (after?: string) => WebSocketLike,
): Promise<void> {
  const { signal } = options;
  let { after } = params;
  let failures = 0;
  while (!signal?.aborted) {
    const end = await readConnection(
      open(after),
      { ...params, after },
      options,
    );
    if (signal?.aborted) return;
    if (end.code === CLOSE_KEY_NOT_ADMITTED) {
      throw new PermissionError(
        "The API key is no longer admitted to the sales stream.",
      );
    }
    after = end.code === CLOSE_RESET ? undefined : end.after;
    failures = end.opened ? 0 : failures + 1;
    if (failures >= MAX_FAILED_OPENS) {
      throw new NetworkError(
        `The sales stream could not be opened ${failures} times in a row.`,
      );
    }
    try {
      await sleep(reconnectDelayMs(failures), signal);
    } catch (error) {
      if (!signal?.aborted) throw error;
    }
  }
}
