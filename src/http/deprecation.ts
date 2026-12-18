import type { DeprecationHookContext } from "../hooks";
import type { HttpMethod } from "./types";

const warned = new Set<string>();

function deprecationLinks(header: string | null, baseUrl: string): string[] {
  if (!header) return [];
  const links: string[] = [];
  for (const match of header.matchAll(/<([^>]*)>([^<]*)/g)) {
    const rel = /;\s*rel\s*=\s*(?:"([^"]*)"|([^\s;,]+))/i.exec(match[2] ?? "");
    const rels = (rel?.[1] ?? rel?.[2] ?? "").toLowerCase().split(/\s+/);
    if (!rels.includes("deprecation")) continue;
    try {
      links.push(new URL(match[1] ?? "", baseUrl).toString());
    } catch {
      continue;
    }
  }
  return links;
}

function sunsetOf(header: string | null): Date | null {
  if (!header) return null;
  const date = new Date(header);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * One notice per deprecated item a response names: one per `rel="deprecation"`
 * link, or a single one for the route when the response carries no link.
 */
export function deprecationNotices(
  method: HttpMethod,
  url: string,
  headers: Headers,
  baseUrl: string,
): DeprecationHookContext[] {
  const deprecation = headers.get("deprecation");
  if (deprecation === null) return [];
  const sunset = sunsetOf(headers.get("sunset"));
  const links = deprecationLinks(headers.get("link"), baseUrl);
  return (links.length > 0 ? links : [null]).map((link) => ({
    method,
    url,
    deprecation,
    sunset,
    link,
  }));
}

/** True the first time this process sees the item. */
export function firstSighting(notice: DeprecationHookContext): boolean {
  const key = notice.link ?? `${notice.method} ${new URL(notice.url).pathname}`;
  if (warned.has(key)) return false;
  warned.add(key);
  return true;
}

export function warnDeprecation(notice: DeprecationHookContext): void {
  const { pathname } = new URL(notice.url);
  const sunset = notice.sunset
    ? ` and may be removed from ${notice.sunset.toISOString().slice(0, 10)}`
    : "";
  const link = notice.link ? ` See ${notice.link}` : "";
  // eslint-disable-next-line no-console -- the default when no onDeprecation hook is set
  console.warn(
    `[skinpricer] ${notice.method} ${pathname} uses a deprecated API feature${sunset}.${link}`,
  );
}
