from __future__ import annotations

import asyncio
import copy
import json
import threading
from typing import Any
from urllib.parse import parse_qs, urlsplit

import pytest
from websockets.exceptions import ConnectionClosed
from websockets.frames import Close

from skinpricer import (
    APIError,
    AuthenticationError,
    NetworkError,
    ParseError,
    PermissionDeniedError,
    ServerError,
    SkinpricerError,
)
from skinpricer.types import SalesStreamMessage

from .conftest import FIXTURES, Reply, make_async_client, make_client

CHAIN: dict[str, Any] = json.loads((FIXTURES / "latest-prices-chain.json").read_text())
LINKS: list[Any] = CHAIN["links"]["all"]
TIME_FIELDS = {"fetchedAt", "updatedAt", "sourceUpdatedAt", "sourceAgeSeconds"}


def without_times(value: Any) -> Any:
    if isinstance(value, list):
        return [without_times(entry) for entry in value]
    if isinstance(value, dict):
        return {key: without_times(entry) for key, entry in value.items() if key not in TIME_FIELDS}
    return value


def comparable(snapshot: Any) -> Any:
    """Points keyed by market: the feed does not keep their order."""
    items = [
        {
            **item,
            "markets": {point["market"]: point for point in item["markets"]},
            "buyOrders": {point["market"]: point for point in item["buyOrders"]},
        }
        for item in snapshot["items"]
    ]
    return without_times({**snapshot, "items": items})


def filtered(snapshot: Any, *, items: Any = None, markets: Any = None, asks: bool, bids: bool, best: bool) -> Any:
    kept = []
    for item in snapshot["items"]:
        if items is not None and item["canonicalItemId"] not in items:
            continue
        selected = lambda point: markets is None or point["market"] in markets  # noqa: E731
        kept.append(
            {
                **item,
                "bestAsk": item["bestAsk"] if best and asks else None,
                "bestBid": item["bestBid"] if best and bids else None,
                "markets": [p for p in item["markets"] if selected(p)] if asks else [],
                "buyOrders": [p for p in item["buyOrders"] if selected(p)] if bids else [],
            }
        )
    return {**snapshot, "items": kept, "itemCount": len(kept)}


def snapshot_reply(snapshot: Any, version: str) -> Reply:
    return Reply(json=snapshot, headers={"etag": f'W/"{version}"'})


def hello(since: str) -> dict[str, Any]:
    return {
        "type": "hello",
        "game": "cs2",
        "since": since,
        "head": since,
        "filter": {"markets": None, "items": None, "sides": None, "best": True},
        "retentionSeconds": 900,
    }


def closed(code: int) -> ConnectionClosed:
    return ConnectionClosed(Close(code, ""), None)


class Sockets:
    """Opens fake WebSockets that play one script each: messages, ("close", code) or "stop"."""

    def __init__(self, stop: Any = None) -> None:
        self.scripts: list[Any] = []
        self.opened: list[Any] = []
        self.stop = stop

    def since(self) -> list[str]:
        return [parse_qs(urlsplit(socket.url).query)["since"][0] for socket in self.opened]

    def factory(self, url: str, headers: dict[str, str]) -> Any:
        script = self.scripts[len(self.opened)] if len(self.opened) < len(self.scripts) else "fail"
        if script == "fail":
            self.opened.append(FakeSocket(url, headers, [], self))
            raise OSError("connection refused")
        socket = FakeSocket(url, headers, list(script), self)
        self.opened.append(socket)
        return socket

    def async_factory(self, url: str, headers: dict[str, str]) -> Any:
        socket = self.factory(url, headers)
        return AsyncFakeSocket(socket)


class FakeSocket:
    def __init__(self, url: str, headers: dict[str, str], script: list[Any], owner: Sockets) -> None:
        self.url = url
        self.headers = headers
        self.script = script
        self.owner = owner
        self.closed_with: int | None = None

    def next_action(self) -> Any:
        if self.closed_with is not None:
            raise closed(self.closed_with)
        if not self.script:
            raise closed(1006)
        return self.script.pop(0)

    def recv(self, timeout: float | None = None) -> str:
        action = self.next_action()
        if action == "stop":
            self.owner.stop.set()
            raise TimeoutError
        if isinstance(action, tuple):
            self.closed_with = action[1]
            raise closed(action[1])
        return json.dumps(action)

    def close(self, code: int = 1000) -> None:
        if self.closed_with is None:
            self.closed_with = code


class AsyncFakeSocket:
    def __init__(self, socket: FakeSocket) -> None:
        self.socket = socket

    async def recv(self) -> str:
        try:
            return self.socket.recv()
        except TimeoutError:
            await asyncio.sleep(3600)
            raise

    async def close(self, code: int = 1000) -> None:
        self.socket.close(code)


def test_replays_a_recorded_chain_to_the_last_snapshot() -> None:
    client, _ = make_client()
    mirror = client.prices.mirror(game="cs2")
    mirror.load(copy.deepcopy(CHAIN["first"]), CHAIN["etag"])
    assert all(mirror.apply(link) for link in copy.deepcopy(LINKS))
    replayed = mirror.to_snapshot()
    assert comparable(replayed) == comparable(CHAIN["last"])
    assert [item["canonicalItemId"] for item in replayed["items"]] == [
        item["canonicalItemId"] for item in CHAIN["last"]["items"]
    ]
    assert replayed["itemCount"] == CHAIN["last"]["itemCount"]
    assert mirror.cursor == LINKS[-1]["to"]
    assert len(mirror) == CHAIN["last"]["itemCount"]


def test_holds_only_what_a_filter_selects() -> None:
    client, _ = make_client()
    markets = CHAIN["filters"]["filtered"]["markets"].split(",")
    items = CHAIN["filters"]["filtered"]["items"].split(",")
    mirror = client.prices.mirror(game="cs2", markets=[f" {m.upper()} " for m in markets], items=items)
    mirror.load(copy.deepcopy(CHAIN["first"]), CHAIN["etag"])
    for link in copy.deepcopy(CHAIN["links"]["filtered"]):
        mirror.apply(link)
    expected = filtered(CHAIN["last"], markets=markets, items=items, asks=True, bids=True, best=False)
    assert comparable(mirror.to_snapshot()) == comparable(expected)

    asks = client.prices.mirror(game="cs2", sides=["ask"])
    asks.load(copy.deepcopy(CHAIN["first"]), CHAIN["etag"])
    for link in copy.deepcopy(CHAIN["links"]["asks"]):
        asks.apply(link)
    assert comparable(asks.to_snapshot()) == comparable(filtered(CHAIN["last"], asks=True, bids=False, best=True))


def test_treats_empty_filter_lists_as_selecting_everything() -> None:
    client, _ = make_client()
    mirror = client.prices.mirror(game="cs2", markets=[" "], items=[], sides=[])
    mirror.load(copy.deepcopy(CHAIN["first"]), CHAIN["etag"])
    for link in copy.deepcopy(LINKS):
        mirror.apply(link)
    assert comparable(mirror.to_snapshot()) == comparable(CHAIN["last"])


def test_skips_a_link_already_applied_and_refuses_one_that_does_not_continue() -> None:
    client, _ = make_client()
    first, second, third = copy.deepcopy(LINKS[:3])
    mirror = client.prices.mirror(game="cs2")
    mirror.load(copy.deepcopy(CHAIN["first"]), CHAIN["etag"])
    mirror.apply(first)
    mirror.apply(second)
    before = json.dumps(mirror.to_snapshot())
    assert mirror.apply(first) is False
    assert mirror.apply(second) is False
    assert json.dumps(mirror.to_snapshot()) == before
    assert mirror.cursor == second["to"]

    other = client.prices.mirror(game="cs2")
    other.load(copy.deepcopy(CHAIN["first"]), CHAIN["etag"])
    with pytest.raises(SkinpricerError, match="does not continue"):
        other.apply(third)
    assert other.cursor == first["from"]


def test_applies_a_link_whole_or_not_at_all() -> None:
    client, _ = make_client()
    link = copy.deepcopy(LINKS[0])
    first, second = link["changes"][:2]
    mirror = client.prices.mirror(game="cs2")
    mirror.load(copy.deepcopy(CHAIN["first"]), CHAIN["etag"])
    before = copy.deepcopy(mirror.to_snapshot())
    with pytest.raises(SkinpricerError, match="unknown, which the copy does not hold"):
        mirror.apply({**link, "changes": [first, {**second, "item": "unknown"}]})
    assert mirror.to_snapshot() == before
    assert mirror.cursor == link["from"]

    added = {
        **link,
        "changes": [{"id": "1", "item": "new", "field": "name", "value": "New item"}, {**second, "item": "new"}],
    }
    assert mirror.apply(added) is True
    item = mirror.item("new")
    assert item is not None and item["name"] == "New item"


def test_syncs_page_by_page_and_takes_a_new_snapshot_on_a_reset() -> None:
    def page(start: int, end: int, complete: bool) -> Reply:
        links = copy.deepcopy(LINKS[start:end])
        return Reply(
            json={
                "game": "cs2",
                "since": LINKS[start]["from"] if start < len(LINKS) else "",
                "head": LINKS[end - 1]["to"] if end else "",
                "complete": complete,
                "retentionSeconds": 900,
                "links": links,
            }
        )

    client, recorder = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]),
        page(0, 3, False),
        page(3, len(LINKS), True),
        Reply(410, json={"success": False, "error": {"code": "FEED_RESET"}}),
        snapshot_reply(copy.deepcopy(CHAIN["last"]), LINKS[-1]["to"]),
        page(0, 0, True),
    )
    mirror = client.prices.mirror(game="cs2")
    first = mirror.sync()
    assert first.snapshot is True and len(first.links) == len(LINKS)
    assert comparable(mirror.to_snapshot()) == comparable(CHAIN["last"])
    assert parse_qs(urlsplit(recorder.urls[2]).query)["since"] == [LINKS[2]["to"]]

    second = mirror.sync()
    assert (second.snapshot, second.links) == (True, [])
    assert mirror.to_snapshot() == CHAIN["last"]
    assert [urlsplit(url).path for url in recorder.urls] == [
        "/v2/prices/latest",
        "/v2/prices/latest/changes",
        "/v2/prices/latest/changes",
        "/v2/prices/latest/changes",
        "/v2/prices/latest",
        "/v2/prices/latest/changes",
    ]


def test_sync_raises_a_feed_reset_after_a_fresh_snapshot() -> None:
    client, _ = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]),
        Reply(410, json={"success": False, "error": {"code": "FEED_RESET"}}),
    )
    with pytest.raises(APIError) as caught:
        client.prices.mirror(game="cs2").sync()
    assert caught.value.status == 410


def stream_script(sockets: Sockets) -> None:
    l0, l1, l2 = LINKS[:3]
    sockets.scripts += [
        [hello(l0["from"]), l0, l1, ("close", 4008)],
        [hello(l1["to"]), l1, l2, {"type": "reset", "game": "cs2", "reason": "chain_break"}, ("close", 4009)],
        [hello(LINKS[-1]["to"]), "stop"],
    ]


def check_stream(sockets: Sockets, links: list[Any], snapshots: list[Any], cursor: str | None) -> None:
    assert sockets.since() == [LINKS[0]["from"], LINKS[1]["to"], LINKS[-1]["to"]]
    url = sockets.opened[0].url
    assert url.startswith("wss://pricing.skinpricer.com/v2/prices/stream?game=cs2&since=")
    assert sockets.opened[0].headers["Authorization"] == "Bearer test-key"
    assert sockets.opened[2].closed_with == 1000
    assert [link["to"] for link in links] == [link["to"] for link in LINKS[:3]]
    assert snapshots == [None, "chain_break"]
    assert cursor == LINKS[-1]["to"]


def test_streams_resumes_after_a_disconnect_and_resets(sleeps: list[float]) -> None:
    stop = threading.Event()
    sockets = Sockets(stop)
    stream_script(sockets)
    client, _ = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]),
        snapshot_reply(copy.deepcopy(CHAIN["last"]), LINKS[-1]["to"]),
        websocket_factory=sockets.factory,
    )
    links: list[Any] = []
    snapshots: list[Any] = []
    mirror = client.prices.mirror(game="cs2")
    mirror.stream(stop=stop, on_link=links.append, on_snapshot=snapshots.append)
    check_stream(sockets, links, snapshots, mirror.cursor)


def test_async_streams_resumes_after_a_disconnect_and_resets(sleeps: list[float]) -> None:
    async def run() -> None:
        stop = asyncio.Event()
        sockets = Sockets(stop)
        stream_script(sockets)
        client, _ = make_async_client(
            snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]),
            snapshot_reply(copy.deepcopy(CHAIN["last"]), LINKS[-1]["to"]),
            websocket_factory=sockets.async_factory,
        )
        links: list[Any] = []
        snapshots: list[Any] = []
        mirror = client.prices.mirror(game="cs2")
        await mirror.stream(stop=stop, on_link=links.append, on_snapshot=snapshots.append)
        check_stream(sockets, links, snapshots, mirror.cursor)

    asyncio.run(run())


def test_stops_without_connecting_when_on_snapshot_stops() -> None:
    stop = threading.Event()
    sockets = Sockets(stop)
    client, _ = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]), websocket_factory=sockets.factory
    )
    client.prices.mirror(game="cs2").stream(stop=stop, on_snapshot=lambda reason: stop.set())
    assert sockets.opened == []


def test_raises_when_the_key_is_no_longer_admitted() -> None:
    sockets = Sockets()
    sockets.scripts.append([("close", 4003)])
    client, _ = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]), websocket_factory=sockets.factory
    )
    with pytest.raises(PermissionDeniedError):
        client.prices.mirror(game="cs2").stream()


def test_raises_when_a_callback_raises(sleeps: list[float]) -> None:
    sockets = Sockets()
    sockets.scripts.append([hello(LINKS[0]["from"]), LINKS[0]])
    client, _ = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]), websocket_factory=sockets.factory
    )

    def fail(link: Any) -> None:
        raise RuntimeError("callback failed")

    with pytest.raises(RuntimeError, match="callback failed"):
        client.prices.mirror(game="cs2").stream(on_link=fail)


def test_gives_up_after_the_stream_fails_to_open_10_times(sleeps: list[float]) -> None:
    sockets = Sockets()
    client, _ = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]), websocket_factory=sockets.factory
    )
    with pytest.raises(NetworkError):
        client.prices.mirror(game="cs2").stream()
    assert len(sockets.opened) == 10
    assert sleeps == [2.0, 4.0, 8.0, 16.0, 30.0, 30.0, 30.0, 30.0, 30.0]


def test_retries_a_snapshot_reload_that_fails_after_a_reset(sleeps: list[float]) -> None:
    stop = threading.Event()
    sockets = Sockets(stop)
    sockets.scripts += [
        [hello(LINKS[0]["from"]), {"type": "reset", "game": "cs2", "reason": "chain_break"}, ("close", 4009)],
        [hello(LINKS[-1]["to"]), "stop"],
    ]
    client, recorder = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]),
        Reply(503, json={}, headers={"retry-after": "5"}),
        snapshot_reply(copy.deepcopy(CHAIN["last"]), LINKS[-1]["to"]),
        websocket_factory=sockets.factory,
    )
    snapshots: list[Any] = []
    client.prices.mirror(game="cs2").stream(stop=stop, on_snapshot=snapshots.append)
    assert len(recorder.calls) == 3
    assert snapshots == [None, "chain_break"]
    assert 5.0 in sleeps
    assert sockets.since() == [LINKS[0]["from"], LINKS[-1]["to"]]


def test_gives_up_after_the_snapshot_fails_to_load_10_times(sleeps: list[float]) -> None:
    sockets = Sockets()
    sockets.scripts.append([{"type": "reset", "game": "cs2", "reason": "gap"}, ("close", 4009)])
    client, recorder = make_client(
        snapshot_reply(copy.deepcopy(CHAIN["first"]), LINKS[0]["from"]),
        Reply(503, json={"message": "rebuilding"}),
        websocket_factory=sockets.factory,
    )
    with pytest.raises(ServerError, match="rebuilding"):
        client.prices.mirror(game="cs2").stream()
    assert len(recorder.calls) == 11
    assert len(sockets.opened) == 1


def test_does_not_retry_a_snapshot_the_key_may_not_load() -> None:
    client, recorder = make_client(Reply(401, json={}))
    with pytest.raises(AuthenticationError):
        client.prices.mirror(game="cs2").stream()
    assert len(recorder.calls) == 1


def test_reset_needs_an_etag() -> None:
    client, _ = make_client(Reply(json=copy.deepcopy(CHAIN["first"])))
    with pytest.raises(SkinpricerError, match="no ETag"):
        client.prices.mirror(game="cs2").reset()


def test_cancelling_a_receive_leaves_no_task_behind() -> None:
    from skinpricer._async._io import receive

    class Silent:
        async def recv(self) -> str:
            await asyncio.sleep(3600)
            return ""

    async def run() -> None:
        task = asyncio.ensure_future(receive(Silent(), asyncio.Event()))
        await asyncio.sleep(0.01)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        await asyncio.sleep(0)
        assert asyncio.all_tasks() == {asyncio.current_task()}

    asyncio.run(run())


def test_sales_stream_resumes_from_processed_messages_and_starts_over_on_reset(sleeps: list[float]) -> None:
    stop = threading.Event()
    sockets = Sockets(stop)
    sockets.scripts = [
        [{"type": "hello", "game": "rust", "after": "1-0", "head": "9-0"}, ("close", 1012)],
        [{"type": "sales", "game": "rust", "cursor": "3-0", "sales": [{"id": "2-1"}]}, ("close", 4008)],
        [{"type": "cursor", "game": "rust", "cursor": "4-0"}, ("close", 1006)],
        [{"type": "reset", "game": "rust", "reason": "cursor_expired"}],
        [{"type": "hello", "game": "rust", "after": None, "head": "10-0"}, ("close", 1012)],
        [("close", 4009)],
        ["stop"],
    ]
    client, _ = make_client(websocket_factory=sockets.factory)
    messages: list[SalesStreamMessage] = []
    client.sales.stream(
        game="rust",
        on_message=messages.append,
        stop=stop,
        after="1-0",
        markets=["skinport"],
        lanes=["history"],
        min_price_cents=500,
    )
    assert [message["type"] for message in messages] == ["hello", "sales", "cursor", "reset", "hello"]
    assert [socket.url for socket in sockets.opened] == [
        f"wss://pricing.skinpricer.com/v2/sales/stream?game=rust{after}&markets=skinport&lanes=history&minPriceCents=500"
        for after in ("&after=1-0", "&after=1-0", "&after=3-0", "&after=4-0", "", "&after=10-0", "")
    ]
    assert all(socket.headers["Authorization"] == "Bearer test-key" for socket in sockets.opened)
    assert sockets.opened[3].closed_with == sockets.opened[-1].closed_with == 1000


def test_async_sales_stream_waits_for_each_callback_and_stops_on_error(sleeps: list[float]) -> None:
    async def run() -> None:
        sockets = Sockets()
        sockets.scripts = [
            [{"type": "cursor", "game": "cs2", "cursor": "1-0"}, ("close", 1012)],
            [{"type": "cursor", "game": "cs2", "cursor": "2-0"}],
        ]
        client, _ = make_async_client(websocket_factory=sockets.async_factory)
        positions: list[str] = []

        async def record(message: SalesStreamMessage) -> None:
            assert message["type"] == "cursor"
            await asyncio.sleep(0)
            if message["cursor"] == "2-0":
                raise RuntimeError("callback failed")
            positions.append(message["cursor"])

        with pytest.raises(RuntimeError, match="callback failed"):
            await client.sales.stream(game="cs2", on_message=record)
        assert positions == ["1-0"]
        assert sockets.opened[1].url.endswith("?game=cs2&after=1-0")
        assert sockets.opened[1].closed_with == 1000

    asyncio.run(run())


def test_sales_stream_rejects_invalid_messages_and_revoked_keys(sleeps: list[float]) -> None:
    sockets = Sockets()
    sockets.scripts = [[{"type": "sales", "game": "cs2", "sales": []}], [("close", 4003)]]
    client, _ = make_client(websocket_factory=sockets.factory)
    messages: list[SalesStreamMessage] = []
    with pytest.raises(ParseError):
        client.sales.stream(game="cs2", on_message=messages.append)
    with pytest.raises(PermissionDeniedError):
        client.sales.stream(game="cs2", on_message=messages.append)
    assert messages == []
    assert sleeps == []


def test_sales_stream_stops_retrying_after_ten_failed_opens(sleeps: list[float]) -> None:
    sockets = Sockets()
    client, _ = make_client(websocket_factory=sockets.factory)
    with pytest.raises(NetworkError):
        client.sales.stream(game="cs2", on_message=print)
    assert len(sockets.opened) == 10
    assert len(sleeps) == 9
