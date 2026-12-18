from __future__ import annotations

import asyncio
import time
from typing import Any

import httpx
import pytest

from skinpricer import (
    APIError,
    AsyncSkinpricerClient,
    AuthenticationError,
    FeatureNotAvailableError,
    NetworkError,
    NotFoundError,
    ParseError,
    PermissionDeniedError,
    RateLimitError,
    RequestTimeoutError,
    RetryConfig,
    ServerError,
    SkinpricerClient,
    ValidationError,
)
from skinpricer._core import retry_delay

from .conftest import Reply, make_async_client, make_client


@pytest.mark.parametrize(
    ("reply", "error_type", "message", "code"),
    [
        (
            Reply(400, json={"success": False, "error": {"code": "BAD", "message": "Invalid", "details": ["a", "b"]}}),
            ValidationError,
            "Invalid: a, b",
            "BAD",
        ),
        (Reply(400, json={"message": ["x must be set"]}), ValidationError, "x must be set", None),
        (Reply(401, json={"message": "Invalid API key"}), AuthenticationError, "Invalid API key", None),
        (
            Reply(403, json={"success": False, "error": {"code": "FEATURE_NOT_AVAILABLE", "message": "Upgrade"}}),
            FeatureNotAvailableError,
            "Upgrade",
            "FEATURE_NOT_AVAILABLE",
        ),
        (
            Reply(
                403,
                json={
                    "success": False,
                    "error": {
                        "code": "FEATURE_NOT_AVAILABLE",
                        "message": "Sales history requires a Pro or Enterprise API key",
                    },
                },
            ),
            FeatureNotAvailableError,
            "Sales history requires a Pro or Enterprise API key",
            "FEATURE_NOT_AVAILABLE",
        ),
        (
            Reply(
                403,
                json={
                    "success": False,
                    "error": {
                        "code": "FORBIDDEN",
                        "message": "Your plan does not include access to this feature",
                    },
                },
            ),
            PermissionDeniedError,
            "Your plan does not include access to this feature",
            "FORBIDDEN",
        ),
        (
            Reply(403, json={"message": "Your plan does not include access to this feature"}),
            PermissionDeniedError,
            "Your plan does not include access to this feature",
            None,
        ),
        (Reply(403, json={"message": "Subscription inactive"}), PermissionDeniedError, "Subscription inactive", None),
        (Reply(404, json={"error": "Not found"}), NotFoundError, "Not found", None),
        (
            Reply(410, json={"success": False, "error": {"code": "FEED_RESET"}}),
            APIError,
            "Request failed with status 410",
            "FEED_RESET",
        ),
        (Reply(502, text="<html>bad gateway</html>"), ServerError, "<html>bad gateway</html>", None),
        (Reply(500), ServerError, "Request failed with status 500", None),
    ],
)
def test_error_mapping(reply: Reply, error_type: type[APIError], message: str, code: str | None) -> None:
    client, _ = make_client(reply)
    with pytest.raises(error_type) as caught:
        client.pricing.get("x")
    assert type(caught.value) is error_type
    assert (caught.value.message, caught.value.code, caught.value.status) == (message, code, reply.status)


def test_validation_messages_and_request_id() -> None:
    client, _ = make_client(
        Reply(400, json={"success": False, "error": {"message": "Bad", "details": ["a"]}, "requestId": "body-id"})
    )
    with pytest.raises(ValidationError) as caught:
        client.pricing.get("x")
    assert caught.value.messages == ["a"]
    assert caught.value.request_id == "body-id"


def test_parse_error() -> None:
    client, _ = make_client(Reply(text="not json", headers={"x-request-id": "r"}))
    with pytest.raises(ParseError) as caught:
        client.pricing.get("x")
    assert (caught.value.status, caught.value.request_id, caught.value.response_body) == (200, "r", "not json")


def test_retries_a_429_after_retry_after(sleeps: list[float]) -> None:
    client, recorder = make_client(
        Reply(429, json={"message": "slow down"}, headers={"retry-after": "3", "x-ratelimit-remaining": "0"}),
        Reply(json={"ok": True}),
        retry=True,
    )
    assert client.pricing.get("x") == {"ok": True}
    assert len(recorder.calls) == 2
    assert sleeps == [3.0]


def test_raises_at_once_when_retry_after_exceeds_max_delay(sleeps: list[float]) -> None:
    client, recorder = make_client(Reply(429, json={}, headers={"retry-after": "60"}), retry=True)
    with pytest.raises(RateLimitError) as caught:
        client.pricing.get("x")
    assert caught.value.retry_after_seconds == 60
    assert len(recorder.calls) == 1
    assert sleeps == []


def test_retries_5xx_and_network_errors_with_backoff(sleeps: list[float]) -> None:
    client, recorder = make_client(
        Reply(503, json={}),
        Reply(error=httpx.ConnectError("refused")),
        Reply(json={"ok": True}),
        retry=RetryConfig(max_retries=2, base_delay=1.0, max_delay=8.0),
    )
    assert client.pricing.get("x") == {"ok": True}
    assert len(recorder.calls) == 3
    assert len(sleeps) == 2
    assert 0 <= sleeps[0] <= 1.0 and 0 <= sleeps[1] <= 2.0


def test_gives_up_after_max_retries(sleeps: list[float]) -> None:
    client, recorder = make_client(Reply(503, json={"message": "down"}), retry=True)
    with pytest.raises(ServerError):
        client.pricing.get("x")
    assert len(recorder.calls) == 3


def test_does_not_retry_post_or_4xx(sleeps: list[float]) -> None:
    client, recorder = make_client(Reply(503, json={}), retry=True)
    with pytest.raises(ServerError):
        client.liquidity.batch(["x"])
    assert len(recorder.calls) == 1
    client, recorder = make_client(Reply(404, json={}), retry=True)
    with pytest.raises(NotFoundError):
        client.pricing.get("x")
    assert len(recorder.calls) == 1


def test_request_options_override_retry_and_timeout(sleeps: list[float]) -> None:
    client, recorder = make_client(Reply(503, json={}), retry=True)
    with pytest.raises(ServerError):
        client.pricing.get("x", options={"retry": False})
    assert len(recorder.calls) == 1
    with pytest.raises(ServerError):
        client.pricing.get("x", options={"retry": RetryConfig(max_retries=1)})
    assert len(recorder.calls) == 3


def test_network_and_timeout_errors() -> None:
    client, _ = make_client(Reply(error=httpx.ReadTimeout("slow")))
    with pytest.raises(RequestTimeoutError):
        client.pricing.get("x")
    client, _ = make_client(Reply(error=httpx.ConnectError("refused")))
    with pytest.raises(NetworkError) as caught:
        client.pricing.get("x")
    assert not isinstance(caught.value, RequestTimeoutError)


def test_auto_throttle_waits_for_the_window(sleeps: list[float]) -> None:
    client, _ = make_client(
        Reply(json={}, headers={"x-ratelimit-remaining": "0", "x-ratelimit-reset": "7"}),
        auto_throttle=True,
    )
    client.pricing.get("x")
    client.pricing.get("x")
    assert len(sleeps) == 1 and 6 < sleeps[0] <= 7


def test_async_retry(sleeps: list[float]) -> None:
    client, recorder = make_async_client(
        Reply(429, json={}, headers={"retry-after": "1"}), Reply(json={"ok": True}), retry=True
    )
    assert asyncio.run(client.pricing.get("x")) == {"ok": True}
    assert len(recorder.calls) == 2 and sleeps == [1.0]


def test_retry_delay() -> None:
    retry = RetryConfig(base_delay=0.25, max_delay=8.0)
    assert retry_delay(0, retry, None, rng=lambda: 1.0) == 0.25
    assert retry_delay(10, retry, None, rng=lambda: 1.0) == 8.0
    assert retry_delay(0, retry, 2) == 2.0
    assert retry_delay(0, retry, 9) is None
    assert retry_delay(0, RetryConfig(respect_retry_after=False), 9, rng=lambda: 0.5) == 0.125


def test_closes_only_its_own_http_client() -> None:
    own: Any = make_client()[0]
    own.close()
    with own:
        pass


class SlowStream(httpx.SyncByteStream, httpx.AsyncByteStream):
    """Sends a chunk every 50 ms, each well inside the per-read timeout."""

    def __iter__(self) -> Any:
        for _ in range(6):
            time.sleep(0.05)
            yield b" "
        yield b"{}"

    async def __aiter__(self) -> Any:
        for _ in range(6):
            await asyncio.sleep(0.05)
            yield b" "
        yield b"{}"


def slow_handler(request: httpx.Request) -> httpx.Response:
    return httpx.Response(200, stream=SlowStream())


def test_timeout_bounds_the_whole_response() -> None:
    client = SkinpricerClient(
        "k", timeout=0.12, retry=False, http_client=httpx.Client(transport=httpx.MockTransport(slow_handler))
    )
    with pytest.raises(RequestTimeoutError):
        client.pricing.get("x")
    async_client = AsyncSkinpricerClient(
        "k", timeout=0.12, retry=False, http_client=httpx.AsyncClient(transport=httpx.MockTransport(slow_handler))
    )
    with pytest.raises(RequestTimeoutError):
        asyncio.run(async_client.pricing.get("x"))


def _deprecated(feature: str) -> Reply:
    return Reply(
        json={},
        headers={
            "Deprecation": "@1797465600",
            "Sunset": "Wed, 17 Feb 2027 00:00:00 GMT",
            "Link": f'</v1/changes?id={feature}>; rel="deprecation"; type="application/json", </v1/next>; rel="next"',
        },
    )


def test_deprecation_warns_once_per_feature(caplog: pytest.LogCaptureFixture) -> None:
    client, _ = make_client(
        _deprecated("sync-once"), _deprecated("sync-once"), base_url="https://pricing.example.com/v1"
    )
    with caplog.at_level("WARNING", logger="skinpricer"):
        client.arbitrage.opportunities()
        client.arbitrage.opportunities()
    assert [record.getMessage() for record in caplog.records] == [
        "GET /v1/arbitrage/opportunities uses a deprecated API feature and may be removed from 2027-02-17."
        " See https://pricing.example.com/v1/changes?id=sync-once"
    ]


def test_deprecation_without_link_names_the_route(caplog: pytest.LogCaptureFixture) -> None:
    client, _ = make_async_client(Reply(json={}, headers={"Deprecation": "@1797465600"}))
    with caplog.at_level("WARNING", logger="skinpricer"):
        asyncio.run(client.status.freshness())
    assert [record.getMessage() for record in caplog.records] == [
        "GET /v1/status/freshness uses a deprecated API feature."
    ]


def test_no_deprecation_header_logs_nothing(caplog: pytest.LogCaptureFixture) -> None:
    client, _ = make_client(Reply(json={}, headers={"Sunset": "Wed, 17 Feb 2027 00:00:00 GMT"}))
    with caplog.at_level("WARNING", logger="skinpricer"):
        client.status.market_latency()
    assert caplog.records == []


def test_deprecation_skips_bad_links_and_reads_error_responses(caplog: pytest.LogCaptureFixture) -> None:
    headers = {
        "Deprecation": "@1797465600",
        "Link": '<http://[bad/x>; rel="deprecation", </v1/changes?id=py-error>; rel="sunset deprecation"',
    }
    client, _ = make_client(Reply(400, json={"message": "bad"}, headers=headers))
    with caplog.at_level("WARNING", logger="skinpricer"), pytest.raises(ValidationError):
        client.status.freshness()
    assert [record.getMessage() for record in caplog.records] == [
        "GET /v1/status/freshness uses a deprecated API feature. See https://pricing.skinpricer.com/v1/changes?id=py-error"
    ]
