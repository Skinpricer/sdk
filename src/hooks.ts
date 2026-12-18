import type { SkinpricerError } from "./errors/base";
import type { RateLimitInfo } from "./http/rate-limit";
import type { HttpMethod } from "./http/types";

export interface RequestHookContext {
  method: HttpMethod;
  url: string;
  attempt: number;
}

export interface ResponseHookContext extends RequestHookContext {
  status: number;
  rateLimit: RateLimitInfo;
}

export interface RetryHookContext extends RequestHookContext {
  delayMs: number;
  status: number | null;
  error?: SkinpricerError;
}

export interface DeprecationHookContext {
  method: HttpMethod;
  url: string;
  /** The raw `Deprecation` header: `@` and the Unix time it was deprecated. */
  deprecation: string;
  /** From the `Sunset` header: when the feature may be removed. */
  sunset: Date | null;
  /** The `rel="deprecation"` link, resolved against the base URL. */
  link: string | null;
}

export interface ClientHooks {
  onRequest?(ctx: RequestHookContext): void | Promise<void>;
  onResponse?(ctx: ResponseHookContext): void | Promise<void>;
  onRetry?(ctx: RetryHookContext): void | Promise<void>;
  /**
   * Called once per deprecated feature and process, the first time a response
   * marks it with a `Deprecation` header. Replaces the default `console.warn`.
   * The request does not wait for it. Features already reported by another
   * client in the same process are not reported again.
   */
  onDeprecation?(ctx: DeprecationHookContext): void | Promise<void>;
}

export async function runHook<C>(
  hook: ((ctx: C) => void | Promise<void>) | undefined,
  ctx: C,
): Promise<void> {
  if (!hook) return;
  try {
    await hook(ctx);
  } catch {
    // ignore
  }
}
