import {
  SkinpricerClient,
  type WebSocketEventLike,
  type WebSocketLike,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "./mock-fetch";

export function setupStream(
  responses: MockResponseInit | MockResponseInit[] = {},
) {
  const mock = createMockFetch(responses);
  const sockets: FakeSocket[] = [];
  const scripts: ((socket: FakeSocket) => void)[] = [];
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
    retry: false,
    webSocket: (url, headers) => {
      const socket = new FakeSocket(url, headers);
      const script = scripts[sockets.length];
      sockets.push(socket);
      setTimeout(() => script?.(socket), 0);
      return socket;
    },
  });
  return { client, mock, sockets, scripts };
}

class FakeSocket implements WebSocketLike {
  private readonly listeners = new Map<
    string,
    ((event: WebSocketEventLike) => void)[]
  >();
  closedWith: number | null = null;

  constructor(
    readonly url: string,
    readonly headers: Record<string, string>,
  ) {}

  get since(): string | null {
    return new URL(this.url).searchParams.get("since");
  }

  addEventListener(
    type: string,
    listener: (event: WebSocketEventLike) => void,
  ): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  close(code = 1000): void {
    this.serverClose(code);
  }

  send(message: unknown): void {
    if (this.closedWith !== null) return;
    for (const listener of this.listeners.get("message") ?? []) {
      listener({ data: JSON.stringify(message) });
    }
  }

  /** Fails like the ws package: an error event, which throws without a listener, then a close. */
  fail(): void {
    const listeners = this.listeners.get("error") ?? [];
    if (listeners.length === 0) throw new Error("Unhandled error event");
    for (const listener of listeners) listener({});
    this.serverClose(1006);
  }

  serverClose(code: number): void {
    if (this.closedWith !== null) return;
    this.closedWith = code;
    for (const listener of this.listeners.get("close") ?? []) {
      listener({ code });
    }
  }
}
