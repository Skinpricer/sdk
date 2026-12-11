from __future__ import annotations

import json
from collections.abc import Callable, Iterator, Sequence
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any

from .._core import RequestOptions, get_meta
from .._errors import (
    ConfigurationError,
    NetworkError,
    ParseError,
    PermissionDeniedError,
    SkinpricerError,
)
from .._mirror_copy import (
    CLOSE_KEY_NOT_ADMITTED,
    CLOSE_RESET,
    MAX_FAILED_OPENS,
    LatestPricesCopy,
    is_feed_reset,
    is_final_load_error,
    reconnect_delay,
    retry_after,
)
from ..types import (
    Game,
    LatestPriceItem,
    LatestPricesFeedResetReason,
    LatestPricesFeedSide,
    LatestPricesLink,
    LatestPricesResponse,
)
from ._io import StopEvent, WebSocketClosed, close_websocket, receive, sleep

if TYPE_CHECKING:
    from .resources import AsyncPricesResource


@dataclass
class LatestPricesSyncResult:
    snapshot: bool = False
    """Whether a new snapshot was loaded, first or after a reset."""
    links: list[LatestPricesLink] = field(default_factory=list)
    """The links applied after the last snapshot loaded."""


@dataclass
class _StreamEnd:
    code: int
    opened: bool
    error: BaseException | None = None


class AsyncLatestPricesMirror:
    """A local copy of `GET /v2/prices/latest` for one game, kept current from the change feed.

    Items and points it returns are live: read them, do not modify them. With a filter
    the copy holds only what the filter selects: the selected items, and in each the
    selected markets and sides. `bestAsk` and `bestBid` are None when the filter does
    not send their changes.
    """

    def __init__(
        self,
        prices: AsyncPricesResource,
        *,
        game: Game,
        markets: Sequence[str] | None = None,
        items: Sequence[str] | None = None,
        sides: Sequence[LatestPricesFeedSide] | None = None,
        best: bool | None = None,
    ) -> None:
        self.game = game
        self._prices = prices
        self._copy = LatestPricesCopy(game, markets, items, sides, best)
        self._reset_reason: LatestPricesFeedResetReason | None = None

    @property
    def cursor(self) -> str | None:
        """The version of the snapshot the copy equals, or None before a snapshot loads."""
        return self._copy.version

    def __len__(self) -> int:
        return len(self._copy.by_id)

    def item(self, canonical_item_id: str) -> LatestPriceItem | None:
        return self._copy.by_id.get(canonical_item_id)

    def items(self) -> Iterator[LatestPriceItem]:
        return iter(self._copy.by_id.values())

    def to_snapshot(self) -> LatestPricesResponse:
        """The copy in snapshot form, items ordered by `canonicalItemId`."""
        return self._copy.to_snapshot()

    def load(self, snapshot: LatestPricesResponse, cursor: str) -> None:
        """Replaces the copy with a `latest_all()` snapshot read without `currency` or
        `include`. `cursor` is its ETag, or the `to` of the last link applied to a copy
        saved earlier."""
        self._copy.load(snapshot, cursor)

    def apply(self, link: LatestPricesLink) -> bool:
        """Applies one link and moves the cursor to its `to`. Returns False for a link
        already applied. A link that does not start at the cursor, or that changes an
        item the copy does not hold, raises and leaves the copy as it was; the copy then
        needs a new snapshot."""
        return self._copy.apply(link)

    async def reset(self, *, options: RequestOptions | None = None) -> None:
        """Loads a new default snapshot of the game."""
        snapshot = await self._prices.latest_all(game=self.game, options=options)
        meta = get_meta(snapshot)
        etag = meta.headers.get("etag") if meta else None
        if not etag:
            raise ParseError("The price snapshot has no ETag to resume from.")
        self.load(snapshot, etag)

    async def sync(self, *, options: RequestOptions | None = None) -> LatestPricesSyncResult:
        """Brings the copy up to date over HTTP: loads a snapshot when there is none or the
        feed answers with a reset, then applies every link after the cursor."""
        result = LatestPricesSyncResult()
        if self._copy.version is None:
            await self.reset(options=options)
            result.snapshot = True
        while True:
            try:
                page = await self._prices.changes(
                    game=self.game, since=self._cursor_or_raise(), **self._copy.feed_filter(), options=options
                )
            except SkinpricerError as error:
                if not is_feed_reset(error) or result.snapshot:
                    raise
                await self.reset(options=options)
                result.snapshot = True
                result.links = []
                continue
            for link in page["links"]:
                if self.apply(link):
                    result.links.append(link)
            if page["complete"] or not page["links"]:
                return result

    async def stream(
        self,
        *,
        stop: StopEvent | None = None,
        on_link: Callable[[LatestPricesLink], object] | None = None,
        on_snapshot: Callable[[LatestPricesFeedResetReason | None], object] | None = None,
    ) -> None:
        """Keeps the copy current over the WebSocket until `stop` is set.

        It resumes from the cursor after a disconnect and loads a new snapshot after a
        reset. A snapshot that fails to load is retried like a stream that fails to open,
        after `Retry-After` when the error carries one. It raises when the key is no longer
        admitted, when the stream or the snapshot cannot be opened 10 times in a row, when
        the snapshot answers with a 4xx other than 408 or 429, or when a callback raises.
        `on_link` runs after each link is applied; `on_snapshot` after a snapshot loads,
        with the reset reason that caused it. Needs `skinpricer[stream]`.
        """
        failures = 0
        stopped = stop.is_set if stop is not None else (lambda: False)
        try:
            while not stopped():
                if self._copy.version is None:
                    try:
                        await self.reset()
                    except SkinpricerError as error:
                        if stopped() or is_final_load_error(error):
                            raise
                        failures += 1
                        if failures >= MAX_FAILED_OPENS:
                            raise
                        await sleep(max(reconnect_delay(failures), retry_after(error)), stop)
                        continue
                    reason, self._reset_reason = self._reset_reason, None
                    if on_snapshot is not None:
                        on_snapshot(reason)
                    if stopped():
                        return
                end = await self._connect(stop, on_link)
                if stopped():
                    return
                if end.error is not None:
                    raise end.error
                if end.code == CLOSE_KEY_NOT_ADMITTED:
                    raise PermissionDeniedError("The API key is no longer admitted to the price stream.")
                failures = 0 if end.opened else failures + 1
                if failures >= MAX_FAILED_OPENS:
                    raise NetworkError(f"The price stream could not be opened {failures} times in a row.")
                await sleep(reconnect_delay(failures), stop)
        except Exception:
            if stopped():
                return
            raise

    async def _connect(
        self, stop: StopEvent | None, on_link: Callable[[LatestPricesLink], object] | None
    ) -> _StreamEnd:
        try:
            connection = await self._prices.stream(
                game=self.game, since=self._cursor_or_raise(), **self._copy.feed_filter()
            )
        except (ConfigurationError, SkinpricerError):
            raise
        except Exception:
            return _StreamEnd(code=1006, opened=False)
        opened = False
        try:
            while True:
                try:
                    data = await receive(connection, stop)
                except WebSocketClosed as closed:
                    if closed.code == CLOSE_RESET:
                        # 4009 follows a reset message; without one the cursor is lost too.
                        self._copy.version = None
                    return _StreamEnd(code=closed.code, opened=opened)
                if data is None:
                    return _StreamEnd(code=1000, opened=opened)
                opened = True
                applied: LatestPricesLink | None = None
                try:
                    message: Any = json.loads(data)
                    if message["type"] == "reset":
                        self._copy.version = None
                        self._reset_reason = message["reason"]
                    elif message["type"] == "link" and self.apply(message):
                        applied = message
                except Exception:
                    # A message that cannot be applied leaves the copy behind the feed.
                    self._copy.version = None
                    return _StreamEnd(code=1000, opened=opened)
                if applied is not None and on_link is not None:
                    try:
                        on_link(applied)
                    except Exception as error:
                        return _StreamEnd(code=1000, opened=opened, error=error)
        finally:
            await close_websocket(connection)

    def _cursor_or_raise(self) -> str:
        if self._copy.version is None:
            raise SkinpricerError("The copy has no snapshot loaded.")
        return self._copy.version
