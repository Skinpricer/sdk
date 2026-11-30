import type { RetryConfig } from "../config";
import type { HttpMethod } from "./types";

export function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

export interface ShouldRetryInput {
  method: HttpMethod;
  attempt: number;
  retry: RetryConfig;
  status: number | null;
}

export function shouldRetry(input: ShouldRetryInput): boolean {
  const { method, attempt, retry, status } = input;
  if (attempt >= retry.maxRetries) return false;
  if (!retry.retryOnMethods.includes(method)) return false;
  if (status === null) return true;
  return isRetryableStatus(status);
}

export function backoffDelayMs(
  attempt: number,
  retry: RetryConfig,
  rng: () => number = Math.random,
): number {
  const ceiling = Math.min(retry.baseDelayMs * 2 ** attempt, retry.maxDelayMs);
  return Math.floor(rng() * ceiling);
}

export interface RetryDelayInput {
  attempt: number;
  retry: RetryConfig;
  retryAfterSeconds: number | null;
  rng?: () => number;
}

/** Returns `null` when `Retry-After` asks for longer than `maxDelayMs`: the request should not be retried. */
export function retryDelayMs(input: RetryDelayInput): number | null {
  const { attempt, retry, retryAfterSeconds, rng } = input;
  if (
    retry.respectRetryAfter &&
    retryAfterSeconds !== null &&
    retryAfterSeconds >= 0
  ) {
    const delayMs = retryAfterSeconds * 1000;
    return delayMs > retry.maxDelayMs ? null : delayMs;
  }
  return backoffDelayMs(attempt, retry, rng);
}
