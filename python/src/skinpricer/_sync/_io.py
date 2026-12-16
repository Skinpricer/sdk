"""Waiting, concurrency and WebSocket I/O for the sync client."""

from __future__ import annotations

import threading
import time
from collections.abc import Callable, Sequence
from concurrent.futures import ThreadPoolExecutor
from typing import Any, TypeVar

from .._core import WebSocketFactory
from .._errors import ConfigurationError

T = TypeVar("T")
R = TypeVar("R")

StopEvent = threading.Event
MessageHandler = Callable[[T], None]

# How often a blocked receive checks whether it should stop.
_POLL_SECONDS = 0.5


def handle_message(handler: MessageHandler[T], message: T) -> None:
    handler(message)


class WebSocketClosed(Exception):
    def __init__(self, code: int) -> None:
        super().__init__(code)
        self.code = code


def sleep(seconds: float, stop: StopEvent | None = None) -> None:
    if stop is None:
        time.sleep(seconds)
    else:
        stop.wait(seconds)


def gather_limited(fn: Callable[[T], R], items: Sequence[T], limit: int) -> list[R]:
    """Runs `fn` over `items` on at most `limit` threads, keeping their order."""
    if limit <= 0:
        raise ValueError("concurrency must be greater than 0")
    if len(items) <= 1:
        return [fn(item) for item in items]
    with ThreadPoolExecutor(max_workers=min(limit, len(items))) as pool:
        return list(pool.map(fn, items))


def open_websocket(url: str, headers: dict[str, str], factory: WebSocketFactory | None) -> Any:
    if factory is not None:
        return factory(url, headers)
    try:
        from websockets.sync.client import connect
    except ImportError as error:
        raise ConfigurationError(
            "WebSocket streams need the websockets package: pip install 'skinpricer[stream]'."
        ) from error
    return connect(url, additional_headers=headers, max_size=None)


def receive(connection: Any, stop: StopEvent | None) -> str | bytes | None:
    """The next message, None once `stop` is set, or WebSocketClosed with the close code."""
    try:
        while True:
            if stop is None:
                message: str | bytes = connection.recv()
                return message
            if stop.is_set():
                return None
            try:
                message = connection.recv(timeout=_POLL_SECONDS)
                return message
            except TimeoutError:
                continue
    except Exception as error:
        raise WebSocketClosed(close_code(error)) from error


def close_code(error: BaseException) -> int:
    received = getattr(error, "rcvd", None)
    code = getattr(received, "code", None)
    return code if isinstance(code, int) else 1006


def close_websocket(connection: Any) -> None:
    try:
        connection.close(1000)
    except Exception:
        pass
