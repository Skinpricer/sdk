from __future__ import annotations

import time
from collections.abc import AsyncIterator
from typing import Any

import httpx

from .._core import (
    MAX_THROTTLE_WAIT,
    FileReader,
    RateLimitInfo,
    RequestInput,
    RequestOptions,
    ResolvedConfig,
    ResponseMeta,
    build_meta,
    build_request,
    parse_json,
    raise_for_error,
    resolve_request_retry,
    retry_delay,
    should_retry,
    warn_deprecations,
)
from .._errors import NetworkError, RateLimitError, RequestTimeoutError, SkinpricerError
from ._io import open_websocket, sleep


class AsyncHttpClient:
    def __init__(self, config: ResolvedConfig, http_client: httpx.AsyncClient | None) -> None:
        self.config = config
        self._client = http_client or httpx.AsyncClient()
        self._owns_client = http_client is None
        self._throttle_until = 0.0

    async def aclose(self) -> None:
        if self._owns_client:
            await self._client.aclose()

    async def open_websocket(self, request: RequestInput) -> Any:
        prepared = build_request(self.config, request)
        url = "ws" + prepared.url[len("http") :]
        return await open_websocket(url, prepared.headers, self.config.websocket_factory)

    async def request(
        self,
        request: RequestInput,
        options: RequestOptions | None = None,
        read_file: FileReader | None = None,
    ) -> tuple[Any, ResponseMeta]:
        options = options or {}
        prepared = build_request(self.config, request)
        retry = resolve_request_retry(self.config.retry, options.get("retry"))
        timeout = options["timeout"] if "timeout" in options else self.config.timeout
        attempt = 0
        while True:
            await self._wait_for_throttle()
            try:
                try:
                    data, meta = await self._send(
                        prepared.method,
                        prepared.url,
                        prepared.headers,
                        prepared.content,
                        timeout or None,
                        request.if_none_match is not None,
                        read_file,
                    )
                except httpx.TimeoutException as error:
                    raise RequestTimeoutError(f"Request timed out after {timeout}s") from error
                except httpx.TransportError as error:
                    raise NetworkError(str(error) or "Network request failed.") from error
                self._record_rate_limit(meta.rate_limit, None)
                return data, meta
            except SkinpricerError as failure:
                if isinstance(failure, RateLimitError) and failure.rate_limit is not None:
                    self._record_rate_limit(failure.rate_limit, failure.retry_after_seconds)
                if retry is None or not should_retry(request.method, attempt, retry, failure.status):
                    raise
                if isinstance(failure, RateLimitError):
                    retry_after = failure.retry_after_seconds
                else:
                    retry_after = failure.rate_limit.retry_after_seconds if failure.rate_limit else None
                delay = retry_delay(attempt, retry, retry_after)
                if delay is None:
                    raise
                await sleep(delay)
                attempt += 1

    async def _send(
        self,
        method: str,
        url: str,
        headers: dict[str, str],
        content: bytes | None,
        timeout: float | None,
        allow_not_modified: bool,
        read_file: FileReader | None,
    ) -> tuple[Any, ResponseMeta]:
        # httpx timeouts bound each network wait, so the deadline bounds the whole read.
        deadline = None if timeout is None else time.monotonic() + timeout
        if read_file is not None:
            headers = {**headers, "Accept-Encoding": "gzip"}
        async with self._client.stream(method, url, headers=headers, content=content, timeout=timeout) as response:
            meta = build_meta(response)
            warn_deprecations(method, url, response.headers, self.config.base_url)
            if allow_not_modified and response.status_code == 304:
                return None, meta
            if read_file is not None and response.is_success:
                # httpx keeps only the first member of a multi-member gzip body, so
                # files are read raw and decompressed here.
                return read_file(await _read(response.aiter_raw(), deadline), meta), meta
            body = await _read(response.aiter_bytes(), deadline)
            raise_for_error(response, body, meta)
            return parse_json(body, meta), meta

    def _record_rate_limit(self, rate_limit: RateLimitInfo, retry_after: int | None) -> None:
        if not self.config.auto_throttle:
            return
        wait = retry_after
        if wait is None and rate_limit.remaining == 0:
            wait = rate_limit.reset_seconds
        if wait is None or wait <= 0:
            return
        until = time.monotonic() + min(float(wait), MAX_THROTTLE_WAIT)
        self._throttle_until = max(self._throttle_until, until)

    async def _wait_for_throttle(self) -> None:
        if not self.config.auto_throttle:
            return
        wait = self._throttle_until - time.monotonic()
        if wait > 0:
            await sleep(wait)


async def _read(chunks: AsyncIterator[bytes], deadline: float | None) -> bytes:
    parts = []
    async for chunk in chunks:
        parts.append(chunk)
        if deadline is not None and time.monotonic() > deadline:
            raise httpx.ReadTimeout("The response did not finish before the timeout.")
    return b"".join(parts)
