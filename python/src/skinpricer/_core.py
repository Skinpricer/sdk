"""Transport-independent pieces shared by the sync and async clients."""

from __future__ import annotations

import gzip
import io
import json
import logging
import random
import re
import zlib
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field, replace
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any, Literal
from urllib.parse import quote, urlencode, urljoin, urlsplit, urlunsplit

import httpx
from typing_extensions import TypedDict

from ._errors import ConfigurationError, ParseError, error_from_response
from ._version import VERSION

DEFAULT_BASE_URL = "https://pricing.skinpricer.com/v1"
DEFAULT_PUBLIC_BASE_URL = "https://api.skinpricer.com/v1"
DEFAULT_TIMEOUT = 30.0
MAX_THROTTLE_WAIT = 60.0

AuthScheme = Literal["Bearer", "ApiKey"]
HttpMethod = Literal["GET", "POST"]


@dataclass(frozen=True)
class RetryConfig:
    """Retries of failed requests. Delays are in seconds."""

    max_retries: int = 2
    base_delay: float = 0.25
    max_delay: float = 8.0
    retry_on_methods: tuple[str, ...] = ("GET",)
    respect_retry_after: bool = True


DEFAULT_RETRY = RetryConfig()


class RequestOptions(TypedDict, total=False):
    """Per-request overrides of the client's timeout and retry settings."""

    timeout: float | None
    retry: RetryConfig | bool


@dataclass(frozen=True)
class RateLimitWindow:
    limit: int | None
    remaining: int | None
    reset_seconds: int | None


@dataclass(frozen=True)
class RateLimitInfo:
    limit: int | None
    remaining: int | None
    reset_seconds: int | None
    month: RateLimitWindow
    retry_after_seconds: int | None


@dataclass(frozen=True)
class ResponseMeta:
    status: int
    request_id: str | None
    rate_limit: RateLimitInfo
    headers: httpx.Headers


WebSocketFactory = Callable[[str, dict[str, str]], Any]
"""Opens a WebSocket to a URL, sending the headers with the upgrade request."""


@dataclass(frozen=True)
class ResolvedConfig:
    api_key: str
    base_url: str
    public_base_url: str
    timeout: float | None
    retry: RetryConfig | None
    headers: dict[str, str]
    auth_scheme: AuthScheme
    user_agent: str
    auto_throttle: bool
    websocket_factory: WebSocketFactory | None = None


def _normalize_base_url(name: str, base_url: str) -> str:
    trimmed = base_url.rstrip("/")
    parts = urlsplit(trimmed)
    if parts.scheme not in ("http", "https") or not parts.netloc:
        raise ConfigurationError(f"`{name}` must be an http: or https: URL (got {base_url!r}).")
    return trimmed


def _derive_public_base_url(base_url: str) -> str:
    parts = urlsplit(base_url)
    host = parts.hostname or ""
    if host.startswith("pricing."):
        netloc = parts.netloc.replace(host, "api." + host[len("pricing.") :], 1)
        return urlunsplit(parts._replace(netloc=netloc)).rstrip("/")
    return DEFAULT_PUBLIC_BASE_URL


def _resolve_retry(retry: RetryConfig | bool | None, base: RetryConfig | None) -> RetryConfig | None:
    if retry is False:
        return None
    if retry is True:
        return base or DEFAULT_RETRY
    if retry is None:
        return base
    return retry


def resolve_config(
    *,
    api_key: str,
    base_url: str | None,
    public_base_url: str | None,
    timeout: float | None,
    retry: RetryConfig | bool,
    headers: Mapping[str, str] | None,
    auth_scheme: AuthScheme,
    user_agent: str | None,
    auto_throttle: bool,
    websocket_factory: WebSocketFactory | None,
) -> ResolvedConfig:
    if not isinstance(api_key, str) or not api_key.strip():
        raise ConfigurationError("A non-empty `api_key` is required.")
    base = _normalize_base_url("base_url", base_url or DEFAULT_BASE_URL)
    return ResolvedConfig(
        api_key=api_key,
        base_url=base,
        public_base_url=_normalize_base_url("public_base_url", public_base_url or _derive_public_base_url(base)),
        timeout=timeout or None,
        retry=_resolve_retry(retry, DEFAULT_RETRY),
        headers=dict(headers or {}),
        auth_scheme=auth_scheme,
        user_agent=user_agent or f"skinpricer-python/{VERSION}",
        auto_throttle=auto_throttle,
        websocket_factory=websocket_factory,
    )


def resolve_request_retry(base: RetryConfig | None, override: RetryConfig | bool | None) -> RetryConfig | None:
    if override is None:
        return base
    return _resolve_retry(override, base)


# --- requests ---------------------------------------------------------------

QueryValue = Any


@dataclass(frozen=True)
class RequestInput:
    method: HttpMethod
    path: str
    query: Mapping[str, QueryValue] = field(default_factory=dict)
    body: Mapping[str, Any] | None = None
    if_none_match: str | None = None
    authenticated: bool = True
    base_url: str | None = None


@dataclass(frozen=True)
class PreparedRequest:
    method: HttpMethod
    url: str
    headers: dict[str, str]
    content: bytes | None


def encode_path_segment(segment: str) -> str:
    """Percent-encodes one dynamic path segment."""
    return quote(segment, safe="!~*'()")


def assert_path_segments(path: str) -> None:
    # URL resolution drops empty, "." and ".." segments, which would reach another route.
    if any(segment in ("", ".", "..") for segment in path.split("/")[1:]):
        raise ConfigurationError(f'Path segments cannot be empty, "." or "..": {path!r}')


def _iso(value: datetime) -> str:
    if value.tzinfo is not None:
        value = value.astimezone(timezone.utc).replace(tzinfo=None)
    return value.isoformat(timespec="milliseconds") + "Z"


def _scalar(value: Any) -> str:
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, datetime):
        return _iso(value)
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def serialize_query(query: Mapping[str, QueryValue]) -> str:
    pairs: list[tuple[str, str]] = []
    for key, value in query.items():
        if value is None:
            continue
        if isinstance(value, (list, tuple)):
            if value:
                pairs.append((key, ",".join(_scalar(entry) for entry in value)))
            continue
        pairs.append((key, _scalar(value)))
    return f"?{urlencode(pairs)}" if pairs else ""


def json_body(body: Mapping[str, Any]) -> dict[str, Any]:
    """Drops unset fields and serializes datetimes, as the API expects."""
    return {
        key: _iso(value) if isinstance(value, datetime) else value for key, value in body.items() if value is not None
    }


def versioned_base_url(base_url: str, version: str) -> str:
    """Selects an API version while keeping any gateway prefix."""
    parts = urlsplit(base_url)
    path = parts.path.rstrip("/")
    path = re.sub(r"/v[0-9]+$", f"/{version}", path) if re.search(r"/v[0-9]+$", path) else f"{path}/{version}"
    return urlunsplit(parts._replace(path=path))


def build_request(config: ResolvedConfig, request: RequestInput) -> PreparedRequest:
    url = (request.base_url or config.base_url) + request.path + serialize_query(request.query)
    headers = {
        "Accept": "application/json",
        "User-Agent": config.user_agent,
        "X-Skinpricer-Client": config.user_agent,
        **{name: value for name, value in config.headers.items() if name.lower() != "authorization"},
    }
    content = None
    if request.body is not None:
        content = json.dumps(json_body(request.body), separators=(",", ":")).encode()
        headers["Content-Type"] = "application/json"
    if request.authenticated:
        headers["Authorization"] = f"{config.auth_scheme} {config.api_key}"
    if request.if_none_match is not None:
        headers["If-None-Match"] = request.if_none_match
    return PreparedRequest(request.method, url, headers, content)


def scoped(request: RequestInput, base_url: str, game: str | None, version: str | None) -> RequestInput:
    """Routes a game-scoped request, or one of a fixed-version resource, to its API version."""
    if game is not None:
        return replace(
            request,
            base_url=versioned_base_url(request.base_url or base_url, "v2"),
            query={**request.query, "game": game},
        )
    if version is not None:
        return replace(request, base_url=versioned_base_url(request.base_url or base_url, version))
    return request


# --- responses --------------------------------------------------------------

_LEADING_INT = re.compile(r"^\s*([+-]?\d+)")


def _read_int(headers: httpx.Headers, name: str) -> int | None:
    raw = headers.get(name)
    if raw is None:
        return None
    match = _LEADING_INT.match(raw)
    return int(match.group(1)) if match else None


def parse_rate_limit(headers: httpx.Headers) -> RateLimitInfo:
    return RateLimitInfo(
        limit=_read_int(headers, "x-ratelimit-limit"),
        remaining=_read_int(headers, "x-ratelimit-remaining"),
        reset_seconds=_read_int(headers, "x-ratelimit-reset"),
        month=RateLimitWindow(
            limit=_read_int(headers, "x-ratelimit-limit-month"),
            remaining=_read_int(headers, "x-ratelimit-remaining-month"),
            reset_seconds=_read_int(headers, "x-ratelimit-reset-month"),
        ),
        retry_after_seconds=_read_int(headers, "retry-after"),
    )


def build_meta(response: httpx.Response) -> ResponseMeta:
    return ResponseMeta(
        status=response.status_code,
        request_id=response.headers.get("x-request-id"),
        rate_limit=parse_rate_limit(response.headers),
        headers=response.headers,
    )


logger = logging.getLogger("skinpricer")
_warned_deprecations: set[str] = set()
_LINK = re.compile(r"<([^>]*)>([^<]*)")
_REL = re.compile(r';\s*rel\s*=\s*(?:"([^"]*)"|([^\s;,]+))', re.IGNORECASE)


def _is_deprecation_link(params: str) -> bool:
    rel = _REL.search(params)
    return rel is not None and "deprecation" in (rel.group(1) or rel.group(2)).lower().split()


def _resolve_link(base_url: str, target: str) -> str | None:
    try:
        return urljoin(base_url, target)
    except ValueError:
        return None


def warn_deprecations(method: str, url: str, headers: httpx.Headers, base_url: str) -> None:
    """Logs a warning the first time this process sees each deprecated feature a response names."""
    if "deprecation" not in headers:
        return
    try:
        sunset: str | None = parsedate_to_datetime(headers.get("sunset", "")).date().isoformat()
    except (TypeError, ValueError):
        sunset = None
    links: list[str | None] = [
        link
        for match in _LINK.finditer(headers.get("link", ""))
        if _is_deprecation_link(match.group(2)) and (link := _resolve_link(base_url, match.group(1))) is not None
    ]
    path = urlsplit(url).path
    for link in links or [None]:
        key = link or f"{method} {path}"
        if key in _warned_deprecations:
            continue
        _warned_deprecations.add(key)
        logger.warning(
            "%s %s uses a deprecated API feature%s.%s",
            method,
            path,
            f" and may be removed from {sunset}" if sunset else "",
            f" See {link}" if link else "",
        )


def raise_for_error(response: httpx.Response, body: bytes, meta: ResponseMeta) -> None:
    if response.is_success:
        return
    text = body.decode("utf-8", errors="replace")
    parsed: Any = text or None
    if text:
        try:
            parsed = json.loads(text)
        except ValueError:
            pass
    raise error_from_response(response.status_code, parsed, meta)


def parse_json(body: bytes, meta: ResponseMeta) -> Any:
    if not body:
        return {}
    try:
        return json.loads(body)
    except ValueError as error:
        raise ParseError(
            "Failed to parse response body as JSON.",
            status=meta.status,
            response_body=body.decode("utf-8", errors="replace"),
            rate_limit=meta.rate_limit,
            request_id=meta.request_id,
        ) from error


class _MetaDict(dict):  # type: ignore[type-arg]
    __slots__ = ("_skinpricer_meta",)
    _skinpricer_meta: ResponseMeta


class _MetaList(list):  # type: ignore[type-arg]
    __slots__ = ("_skinpricer_meta",)
    _skinpricer_meta: ResponseMeta


def attach_meta(data: Any, meta: ResponseMeta) -> Any:
    wrapped: _MetaDict | _MetaList
    if isinstance(data, dict):
        wrapped = _MetaDict(data)
    elif isinstance(data, list):
        wrapped = _MetaList(data)
    else:
        return data
    wrapped._skinpricer_meta = meta
    return wrapped


def get_meta(value: object) -> ResponseMeta | None:
    """The status, request id, rate limit and headers of the response a result came from."""
    meta = getattr(value, "_skinpricer_meta", None)
    return meta if isinstance(meta, ResponseMeta) else None


# --- retries ----------------------------------------------------------------


def should_retry(method: str, attempt: int, retry: RetryConfig, status: int | None) -> bool:
    if attempt >= retry.max_retries or method not in retry.retry_on_methods:
        return False
    return status is None or status == 429 or status >= 500


def retry_delay(
    attempt: int,
    retry: RetryConfig,
    retry_after_seconds: int | None,
    rng: Callable[[], float] = random.random,
) -> float | None:
    """Seconds to wait before the next attempt, or None when `Retry-After` exceeds `max_delay`."""
    if retry.respect_retry_after and retry_after_seconds is not None and retry_after_seconds >= 0:
        return None if retry_after_seconds > retry.max_delay else float(retry_after_seconds)
    return rng() * min(retry.base_delay * 2.0**attempt, retry.max_delay)


# --- NDJSON files -----------------------------------------------------------

_GZIP_MAGIC = b"\x1f\x8b\x08"
_BOM = b"\xef\xbb\xbf"


def read_ndjson_rows(raw: bytes, meta: ResponseMeta, file_name: str) -> list[Any]:
    """Parses a gzip (one or more members) or plain NDJSON body into its rows."""
    rows: list[Any] = []
    first = True
    try:
        reader: io.BufferedIOBase = io.BytesIO(raw)
        head = raw[:3]
        while head == _GZIP_MAGIC:
            unzipped = gzip.GzipFile(fileobj=reader)
            reader = unzipped
            head = unzipped.peek(3)[:3]
        for line in reader:
            if first:
                first = False
                if line.startswith(_BOM):
                    line = line[len(_BOM) :]
            line = line.rstrip(b"\n")
            if not line:
                continue
            try:
                rows.append(json.loads(line.decode()))
            except ValueError as error:
                raise ParseError(
                    f"Failed to parse a {file_name} line.",
                    status=meta.status,
                    response_body=line.decode("utf-8", errors="replace"),
                    rate_limit=meta.rate_limit,
                    request_id=meta.request_id,
                ) from error
    except (OSError, EOFError, zlib.error) as error:
        raise ParseError(
            f"The {file_name} is not valid gzip data.",
            status=meta.status,
            rate_limit=meta.rate_limit,
            request_id=meta.request_id,
        ) from error
    return rows


def read_prices_rolling_file(raw: bytes, meta: ResponseMeta) -> dict[str, Any]:
    return {
        "etag": meta.headers.get("etag"),
        "windowEnd": meta.headers.get("x-rolling-window-end"),
        "receivedThrough": meta.headers.get("x-rolling-received-through"),
        "rows": read_ndjson_rows(raw, meta, "rolling statistics file"),
    }


def read_prices_daily_file(raw: bytes, meta: ResponseMeta) -> dict[str, Any]:
    etag = meta.headers.get("etag")
    return {
        "etag": etag,
        "version": None if etag is None else re.sub(r'^(W/)?"(.*)"$', r"\2", etag),
        "final": meta.headers.get("x-prices-final") == "true",
        "rows": read_ndjson_rows(raw, meta, "daily closing quotes file"),
    }


def read_sales_daily_file(raw: bytes, meta: ResponseMeta) -> dict[str, Any]:
    return {
        "etag": meta.headers.get("etag"),
        "final": meta.headers.get("x-sales-final") == "true",
        "receivedThrough": meta.headers.get("x-sales-received-through"),
        "rows": read_ndjson_rows(raw, meta, "daily sales file"),
    }


FileReader = Callable[[bytes, ResponseMeta], Any]
