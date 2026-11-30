import { ConfigurationError } from "../errors/network-errors";
import type { HttpClient, RequestOptions } from "../http/http-client";
import type { BodyReader } from "../http/parse-response";
import type { BuildRequestInput } from "../http/request-builder";
import type { WebSocketLike } from "../http/types";
import type { Game } from "../types/games";
import { attachMeta } from "../meta";

/** Params of a conditional GET that carry no ETag, so the call never resolves to null. */
export type Unconditional<P extends { ifNoneMatch?: string }> = P & {
  ifNoneMatch?: undefined;
};

/**
 * URL parsing resolves empty, `.` and `..` segments, so a request built from
 * one would reach a different endpoint than the method implies.
 */
function assertPathSegments(path: string): void {
  const segments = path.split("/").slice(1);
  if (
    segments.some(
      (segment) => segment === "" || segment === "." || segment === "..",
    )
  ) {
    throw new ConfigurationError(
      `Path segments cannot be empty, "." or "..": "${path}"`,
    );
  }
}

/** Routes a game-scoped request, or one of a fixed-version resource, to its API version. */
function scoped(
  http: HttpClient,
  input: BuildRequestInput,
  game: Game | undefined,
  version: "v2" | undefined,
): BuildRequestInput {
  if (game !== undefined) {
    return {
      ...input,
      baseUrl: http.versionedBaseUrl("v2", input.baseUrl),
      query: { ...input.query, game },
    };
  }
  if (version !== undefined) {
    return { ...input, baseUrl: http.versionedBaseUrl(version, input.baseUrl) };
  }
  return input;
}

/** Shared base for resource namespaces. Holds the {@link HttpClient}. */
export abstract class BaseResource {
  /** API version of every route on this resource. Game-scoped resources always use v2. */
  protected readonly apiVersion?: "v2";

  constructor(
    protected readonly http: HttpClient,
    private readonly game?: Game,
  ) {}

  /** Performs a request and returns the data with {@link ResponseMeta} attached. */
  protected async call<T>(
    input: BuildRequestInput,
    options?: RequestOptions,
    readBody?: BodyReader<T>,
  ): Promise<T> {
    assertPathSegments(input.path);
    const { data, meta } = await this.http.request<T>(
      scoped(this.http, input, this.game, this.apiVersion),
      options,
      readBody,
    );
    return attachMeta(data, meta);
  }

  /** Opens a WebSocket to a GET route of this resource. */
  protected openWebSocket(input: BuildRequestInput): WebSocketLike {
    return this.http.openWebSocket(
      scoped(this.http, input, this.game, this.apiVersion),
    );
  }
}
