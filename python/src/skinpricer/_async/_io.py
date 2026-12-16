"""Waiting, concurrency and WebSocket I/O for the async client."""

from __future__ import annotations

import asyncio
import inspect
from collections.abc import Awaitable, Callable, Sequence
from typing import Any, TypeVar

from .._core import WebSocketFactory
from .._errors import ConfigurationError

T = TypeVar("T")
R = TypeVar("R")

StopEvent = asyncio.Event
MessageHandler = Callable[[T], Awaitable[None] | None]


async def handle_message(handler: MessageHandler[T], message: T) -> None:
    result = handler(message)
    if inspect.isawaitable(result):
        await result


class WebSocketClosed(Exception):
    def __init__(self, code: int) -> None:
        super().__init__(code)
        self.code = code


async def sleep(seconds: float, stop: StopEvent | None = None) -> None:
    if stop is None:
        await asyncio.sleep(seconds)
        return
    try:
        await asyncio.wait_for(stop.wait(), seconds)
    except asyncio.TimeoutError:
        pass


async def gather_limited(fn: Callable[[T], Awaitable[R]], items: Sequence[T], limit: int) -> list[R]:
    """Runs `fn` over `items`, at most `limit` at a time, keeping their order."""
    if limit <= 0:
        raise ValueError("concurrency must be greater than 0")
    semaphore = asyncio.Semaphore(limit)

    async def run(item: T) -> R:
        async with semaphore:
            return await fn(item)

    return list(await asyncio.gather(*(run(item) for item in items)))


async def open_websocket(url: str, headers: dict[str, str], factory: WebSocketFactory | None) -> Any:
    if factory is not None:
        connection = factory(url, headers)
        return await connection if inspect.isawaitable(connection) else connection
    try:
        from websockets.asyncio.client import connect
    except ImportError as error:
        raise ConfigurationError(
            "WebSocket streams need the websockets package: pip install 'skinpricer[stream]'."
        ) from error
    return await connect(url, additional_headers=headers, max_size=None)


async def receive(connection: Any, stop: StopEvent | None) -> str | bytes | None:
    """The next message, None once `stop` is set, or WebSocketClosed with the close code."""
    try:
        if stop is None:
            message: str | bytes = await connection.recv()
            return message
        receiving = asyncio.ensure_future(connection.recv())
        stopping = asyncio.ensure_future(stop.wait())
        try:
            await asyncio.wait({receiving, stopping}, return_when=asyncio.FIRST_COMPLETED)
        finally:
            for task in (receiving, stopping):
                task.cancel()
            await asyncio.gather(receiving, stopping, return_exceptions=True)
        if not receiving.cancelled() and receiving.exception() is None:
            message = receiving.result()
            return message
        if not receiving.cancelled():
            raise receiving.exception()
        return None
    except Exception as error:
        raise WebSocketClosed(close_code(error)) from error


def close_code(error: BaseException) -> int:
    received = getattr(error, "rcvd", None)
    code = getattr(received, "code", None)
    return code if isinstance(code, int) else 1006


async def close_websocket(connection: Any) -> None:
    try:
        await connection.close(1000)
    except Exception:
        pass
