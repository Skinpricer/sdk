export type HttpMethod = "GET" | "POST";

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

/** The part of a WebSocket the SDK uses: the global `WebSocket` and the ws package both fit. */
export interface WebSocketLike {
  addEventListener(
    type: "open" | "message" | "close" | "error",
    listener: (event: WebSocketEventLike) => void,
  ): void;
  close(code?: number, reason?: string): void;
}

export interface WebSocketEventLike {
  /** A message's payload. */
  data?: unknown;
  /** A close event's code. */
  code?: number;
}

/** Opens a WebSocket that sends `headers` with its upgrade request. */
export type WebSocketFactory = (
  url: string,
  headers: Record<string, string>,
) => WebSocketLike;
