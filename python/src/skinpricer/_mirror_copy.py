"""The snapshot copy behind the price mirrors: every change applied in memory, no transport."""

from __future__ import annotations

import re
from collections import OrderedDict
from collections.abc import Sequence
from typing import Any, cast

from ._errors import APIError, RateLimitError, SkinpricerError
from .types import (
    Game,
    LatestPriceItem,
    LatestPricesChange,
    LatestPricesLink,
    LatestPricesResponse,
)

RECENT_LINKS = 1024
MAX_FAILED_OPENS = 10
MAX_RECONNECT_DELAY = 30.0
CLOSE_KEY_NOT_ADMITTED = 4003
CLOSE_RESET = 4009

_SNAPSHOT_KEYS = ("generatedAt", "game", "items", "itemCount")


def cursor_version(cursor: str) -> str:
    """The version an ETag names: `W/"…"`, quoted or bare."""
    value = cursor.strip()
    value = value[2:] if value.startswith("W/") else value
    match = re.fullmatch(r'"(.*)"', value)
    return match.group(1) if match else value


def is_feed_reset(error: BaseException) -> bool:
    return isinstance(error, APIError) and error.status == 410


def is_final_load_error(error: BaseException) -> bool:
    """A snapshot load that a later attempt cannot fix: a 4xx other than 408 and 429."""
    status = error.status if isinstance(error, APIError) else None
    return status is not None and 400 <= status < 500 and status not in (408, 429)


def reconnect_delay(failures: int) -> float:
    return float(min(2**failures, MAX_RECONNECT_DELAY))


def retry_after(error: BaseException) -> float:
    seconds: int | None = None
    if isinstance(error, RateLimitError):
        seconds = error.retry_after_seconds
    elif isinstance(error, SkinpricerError) and error.rate_limit is not None:
        seconds = error.rate_limit.retry_after_seconds
    return float(seconds) if seconds is not None and seconds > 0 else 0.0


def _replace_point(points: list[Any], market: str, value: Any) -> None:
    index = next((i for i, point in enumerate(points) if point["market"] == market), -1)
    if value is None:
        if index >= 0:
            del points[index]
    elif index >= 0:
        points[index] = value
    else:
        points.append(value)


def _clean(values: Sequence[str] | None, lower: bool = False) -> list[str] | None:
    # As the API reads them: entries trimmed, an empty list selects everything.
    kept = [value.strip().lower() if lower else value.strip() for value in values or []]
    kept = [value for value in kept if value]
    return kept or None


class LatestPricesCopy:
    def __init__(
        self,
        game: Game,
        markets: Sequence[str] | None,
        items: Sequence[str] | None,
        sides: Sequence[str] | None,
        best: bool | None,
    ) -> None:
        self.game = game
        self.markets = _clean(markets, lower=True)
        self.items = _clean(items)
        self.sides = _clean(sides, lower=True)
        self.best_filter = best
        self._market_set = set(self.markets) if self.markets else None
        self._item_set = set(self.items) if self.items else None
        self._asks = not self.sides or "ask" in self.sides
        self._bids = not self.sides or "bid" in self.sides
        self._best = best if best is not None else not self.markets
        self.by_id: dict[str, LatestPriceItem] = {}
        self._applied: OrderedDict[str, None] = OrderedDict()
        self._envelope: dict[str, Any] = {}
        self._generated_at = ""
        self.version: str | None = None

    def feed_filter(self) -> dict[str, Any]:
        return {"markets": self.markets, "items": self.items, "sides": self.sides, "best": self.best_filter}

    def to_snapshot(self) -> LatestPricesResponse:
        items = [self.by_id[key] for key in sorted(self.by_id)]
        return cast(
            LatestPricesResponse,
            {
                "generatedAt": self._generated_at,
                "game": self.game,
                **self._envelope,
                "items": items,
                "itemCount": len(items),
            },
        )

    def _selected(self, point: Any) -> bool:
        return self._market_set is None or str(point["market"]).lower() in self._market_set

    def load(self, snapshot: LatestPricesResponse, cursor: str) -> None:
        self._envelope = {key: value for key, value in snapshot.items() if key not in _SNAPSHOT_KEYS}
        self._generated_at = snapshot["generatedAt"]
        self.by_id.clear()
        self._applied.clear()
        for item in snapshot["items"]:
            item_id = item["canonicalItemId"]
            if self._item_set is not None and item_id not in self._item_set:
                continue
            copy: LatestPriceItem = {
                **item,
                "bestAsk": item["bestAsk"] if self._best and self._asks else None,
                "bestBid": item["bestBid"] if self._best and self._bids else None,
                "markets": [point for point in item["markets"] if self._selected(point)] if self._asks else [],
                "buyOrders": [point for point in item["buyOrders"] if self._selected(point)] if self._bids else [],
            }
            self.by_id[item_id] = copy
        self.version = cursor_version(cursor)

    def apply(self, link: LatestPricesLink) -> bool:
        to = cursor_version(link["to"])
        if to in self._applied:
            return False
        if self.version is None or cursor_version(link["from"]) != self.version:
            raise SkinpricerError(
                f"The link from {link['from']} does not continue the copy at {self.version or 'no snapshot'}."
            )
        self._check(link["changes"])
        for change in link["changes"]:
            self._apply_change(change)
        envelope = link.get("envelope")
        if envelope:
            self._envelope = dict(envelope)
        self._generated_at = link["generatedAt"]
        self.version = to
        self._applied[to] = None
        if len(self._applied) > RECENT_LINKS:
            self._applied.popitem(last=False)
        return True

    def _check(self, changes: list[LatestPricesChange]) -> None:
        """Raises before anything changes when a change names an item the copy would not hold."""
        held: dict[str, bool] = {}
        for change in changes:
            item = change["item"]
            if change["field"] == "name":
                held[item] = change["value"] is not None
            elif not held.get(item, item in self.by_id):
                raise SkinpricerError(f"Change {change['id']} is for item {item}, which the copy does not hold.")

    def _apply_change(self, change: LatestPricesChange) -> None:
        item_id = change["item"]
        field = change["field"]
        if change["field"] == "name":
            name = change["value"]
            if name is None:
                self.by_id.pop(item_id, None)
            elif item_id in self.by_id:
                self.by_id[item_id]["name"] = name
            else:
                self.by_id[item_id] = {
                    "name": name,
                    "canonicalItemId": item_id,
                    "bestAsk": None,
                    "bestBid": None,
                    "markets": [],
                    "buyOrders": [],
                }
        elif change["field"] == "bestAsk" or change["field"] == "bestBid":
            self.by_id[item_id][field] = change["value"]
        elif change["field"] == "markets":
            _replace_point(self.by_id[item_id]["markets"], change["market"], change["value"])
        elif change["field"] == "buyOrders":
            _replace_point(self.by_id[item_id]["buyOrders"], change["market"], change["value"])
