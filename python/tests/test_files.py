from __future__ import annotations

import asyncio
import gzip

import pytest

from skinpricer import ParseError, ServerError

from .conftest import FIXTURES, Reply, make_async_client, make_client

ROLLING = (FIXTURES / "prices-rolling.ndjson").read_text()
FILE_HEADERS = {
    "content-type": "application/gzip",
    "etag": '"f00d"',
    "x-rolling-window-end": "2026-11-27",
    "x-rolling-received-through": "2026-11-28T06:39:15.000Z",
}


def members(*parts: str | bytes) -> bytes:
    return b"".join(gzip.compress(part.encode() if isinstance(part, str) else part) for part in parts)


@pytest.mark.parametrize("content_encoding", [False, True])
def test_reads_a_rolling_file(content_encoding: bool) -> None:
    headers = {**FILE_HEADERS, **({"content-encoding": "gzip"} if content_encoding else {})}
    client, recorder = make_client(Reply(content=members(ROLLING), headers=headers))
    file = client.prices.rolling(game="cs2")
    assert recorder.urls == ["https://pricing.skinpricer.com/v2/prices/rolling?game=cs2"]
    assert (file["etag"], file["windowEnd"], file["receivedThrough"]) == (
        '"f00d"',
        "2026-11-27",
        "2026-11-28T06:39:15.000Z",
    )
    assert [row["market"] for row in file["rows"]] == ["csfloat", "youpin", "steamcommunity"]
    ask = file["rows"][0]
    assert ask["kind"] == "ask"
    assert ask["windows"]["90d"] == {"count": 0, "median": None, "usdCentsMedian": None, "completeness": "complete"}


@pytest.mark.parametrize("content_encoding", [False, True])
def test_reads_every_gzip_member(content_encoding: bool) -> None:
    headers = {**FILE_HEADERS, **({"content-encoding": "gzip"} if content_encoding else {})}
    lines = ROLLING.splitlines(keepends=True)
    client, _ = make_client(Reply(content=members(*lines), headers=headers))
    assert len(client.prices.rolling(game="cs2")["rows"]) == 3


def test_reads_a_line_split_across_members() -> None:
    text = f'{ROLLING}{{"itemName":"Süd"}}\n'.encode()
    cut = text.index("ü".encode()) + 1
    client, _ = make_client(Reply(content=members(text[:cut], text[cut:]), headers=FILE_HEADERS))
    rows = client.prices.rolling(game="cs2")["rows"]
    assert len(rows) == 4 and rows[3] == {"itemName": "Süd"}


def test_drops_a_byte_order_mark_only_at_the_start() -> None:
    client, _ = make_client(Reply(content=members("﻿" + ROLLING), headers=FILE_HEADERS))
    assert len(client.prices.rolling(game="cs2")["rows"]) == 3
    client, _ = make_client(Reply(content=members(ROLLING, "﻿{}\n"), headers=FILE_HEADERS))
    with pytest.raises(ParseError) as caught:
        client.prices.rolling(game="cs2")
    assert caught.value.response_body == "﻿{}"


def test_reads_a_plain_body() -> None:
    client, _ = make_client(Reply(text=ROLLING, headers=FILE_HEADERS))
    assert len(client.prices.rolling(game="rust")["rows"]) == 3


def test_skips_a_gzip_header_sequence_inside_a_member() -> None:
    # The trailer stores the length 0x00088b1f as 1f 8b 08 00.
    size = 0x88B1F
    lines: list[str] = []
    total = 0
    while total + 40 < size:
        line = f'{{"i":{len(lines)}}}\n'
        lines.append(line)
        total += len(line)
    last = f'{{"i":{len(lines)}}}'
    lines.append(last + " " * (size - total - len(last) - 1) + "\n")
    text = "".join(lines)
    assert len(text) == size
    member = gzip.compress(text.encode())
    assert member[-4:] == bytes([0x1F, 0x8B, 0x08, 0x00])
    client, _ = make_client(Reply(content=member + members(ROLLING), headers=FILE_HEADERS))
    rows = client.prices.rolling(game="cs2")["rows"]
    assert rows[0] == {"i": 0}
    assert rows[-3]["market"] == "csfloat"


def test_rejects_a_corrupt_gzip_body() -> None:
    body = members(ROLLING)
    client, _ = make_client(Reply(content=body[:-8], headers=FILE_HEADERS))
    with pytest.raises(ParseError):
        client.prices.rolling(game="cs2")


def test_parse_error_carries_the_line_and_request_id() -> None:
    client, _ = make_client(
        Reply(content=members(ROLLING + '{"game":\n'), headers={**FILE_HEADERS, "x-request-id": "req-1"})
    )
    with pytest.raises(ParseError) as caught:
        client.prices.rolling(game="cs2")
    error = caught.value
    assert (error.message, error.status, error.response_body, error.request_id) == (
        "Failed to parse a rolling statistics file line.",
        200,
        '{"game":',
        "req-1",
    )


def test_returns_none_when_unchanged() -> None:
    client, recorder = make_client(Reply(status=304, headers={"etag": '"f00d"'}))
    assert client.prices.rolling(game="cs2", if_none_match='"f00d"') is None
    assert recorder.calls[0].headers["if-none-match"] == '"f00d"'


def test_server_error_keeps_retry_after() -> None:
    client, _ = make_client(
        Reply(
            503,
            json={"error": "PRICES_ROLLING_UNAVAILABLE", "message": "Not built yet."},
            headers={"retry-after": "300"},
        )
    )
    with pytest.raises(ServerError) as caught:
        client.prices.rolling(game="cs2")
    assert caught.value.rate_limit is not None and caught.value.rate_limit.retry_after_seconds == 300
    assert caught.value.message == "Not built yet."


def test_reads_a_daily_sales_file() -> None:
    row = '{"date":"2026-11-27","game":"cs2","itemName":"x","market":"csfloat"}\n'
    headers = {"etag": '"d1"', "x-sales-final": "true", "x-sales-received-through": "2026-11-28T00:00:00Z"}
    client, recorder = make_client(Reply(content=members(row, row), headers=headers))
    file = client.sales.daily(game="cs2", date="2026-11-27")
    assert recorder.urls == ["https://pricing.skinpricer.com/v2/sales/daily?game=cs2&date=2026-11-27"]
    assert (file["etag"], file["final"], file["receivedThrough"], len(file["rows"])) == (
        '"d1"',
        True,
        "2026-11-28T00:00:00Z",
        2,
    )


def test_reads_a_daily_closing_quotes_file() -> None:
    row = '{"date":"2026-12-01","game":"cs2","itemId":"cm1","market":"csfloat","askLowUsdCents":1410}\n'
    headers = {"etag": '"v7"', "x-prices-final": "false", "x-prices-rows": "2"}
    client, recorder = make_client(Reply(content=members(row, row), headers=headers))
    file = client.prices.daily(game="cs2", date="2026-12-01")
    assert recorder.urls == ["https://pricing.skinpricer.com/v2/prices/daily?game=cs2&date=2026-12-01"]
    assert (file["etag"], file["version"], file["final"], len(file["rows"])) == ('"v7"', "v7", False, 2)


def test_returns_none_for_an_unchanged_daily_closing_quotes_file() -> None:
    client, recorder = make_client(Reply(status=304, headers={"etag": 'W/"v7"'}))
    assert client.prices.daily(game="cs2", date="2026-12-01", if_none_match='W/"v7"') is None
    assert recorder.calls[0].headers["if-none-match"] == 'W/"v7"'


def test_async_reads_every_member() -> None:
    lines = ROLLING.splitlines(keepends=True)
    client, _ = make_async_client(Reply(content=members(*lines), headers={**FILE_HEADERS, "content-encoding": "gzip"}))
    assert len(asyncio.run(client.prices.rolling(game="cs2"))["rows"]) == 3


def test_rejects_a_truncated_gzip_header() -> None:
    client, _ = make_client(Reply(content=b"\x1f\x8b\x08", headers=FILE_HEADERS))
    with pytest.raises(ParseError):
        client.prices.rolling(game="cs2")
