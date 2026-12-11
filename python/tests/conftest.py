from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import httpx
import pytest

from skinpricer import AsyncSkinpricerClient, SkinpricerClient

# Recorded API responses shared with the TypeScript tests.
FIXTURES = Path(__file__).resolve().parents[2] / "test" / "fixtures"


@dataclass
class Reply:
    status: int = 200
    json: Any = None
    text: str | None = None
    content: bytes | None = None
    headers: dict[str, str] = field(default_factory=dict)
    error: Exception | None = None


@dataclass
class Recorder:
    """Answers each request with the next reply, repeating the last one."""

    replies: list[Reply]
    calls: list[httpx.Request] = field(default_factory=list)

    def __call__(self, request: httpx.Request) -> httpx.Response:
        request.read()
        self.calls.append(request)
        reply = self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]
        if reply.error is not None:
            raise reply.error
        if reply.content is not None:
            content = reply.content
        elif reply.text is not None:
            content = reply.text.encode()
        elif reply.json is not None:
            content = json.dumps(reply.json).encode()
        else:
            content = b""
        # An unread stream, as a real transport returns, so raw reads see the bytes as sent.
        return httpx.Response(reply.status, headers=reply.headers, stream=httpx.ByteStream(content))

    @property
    def urls(self) -> list[str]:
        return [str(call.url) for call in self.calls]


def make_client(*replies: Reply, **kwargs: Any) -> tuple[SkinpricerClient, Recorder]:
    recorder = Recorder(list(replies) or [Reply(json={})])
    kwargs.setdefault("retry", False)
    client = SkinpricerClient("test-key", http_client=httpx.Client(transport=httpx.MockTransport(recorder)), **kwargs)
    return client, recorder


def make_async_client(*replies: Reply, **kwargs: Any) -> tuple[AsyncSkinpricerClient, Recorder]:
    recorder = Recorder(list(replies) or [Reply(json={})])
    kwargs.setdefault("retry", False)
    client = AsyncSkinpricerClient(
        "test-key", http_client=httpx.AsyncClient(transport=httpx.MockTransport(recorder)), **kwargs
    )
    return client, recorder


@pytest.fixture
def sleeps(monkeypatch: pytest.MonkeyPatch) -> list[float]:
    """Records every wait of the sync and async clients instead of waiting."""
    delays: list[float] = []

    def sleep(seconds: float, stop: Any = None) -> None:
        delays.append(seconds)

    async def async_sleep(seconds: float, stop: Any = None) -> None:
        delays.append(seconds)

    for module in ("skinpricer._sync._http", "skinpricer._sync.mirror"):
        monkeypatch.setattr(f"{module}.sleep", sleep)
    for module in ("skinpricer._async._http", "skinpricer._async.mirror"):
        monkeypatch.setattr(f"{module}.sleep", async_sleep)
    return delays
