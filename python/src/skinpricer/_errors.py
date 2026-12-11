from __future__ import annotations

import re
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from ._core import RateLimitInfo, ResponseMeta


class SkinpricerError(Exception):
    """Base class of every error the client raises."""

    def __init__(
        self,
        message: str,
        *,
        status: int | None = None,
        code: str | None = None,
        request_id: str | None = None,
        response_body: Any = None,
        rate_limit: RateLimitInfo | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code
        self.request_id = request_id
        self.response_body = response_body
        self.rate_limit = rate_limit


class APIError(SkinpricerError):
    """An error response from the API."""


class ValidationError(APIError):
    """400: the request was rejected. `messages` has one entry per rejected field."""

    def __init__(self, message: str, *, messages: list[str] | None = None, **kwargs: Any) -> None:
        super().__init__(message, **kwargs)
        self.messages = messages or []


class AuthenticationError(APIError):
    """401: the API key is missing, invalid, expired or revoked."""


class PermissionDeniedError(APIError):
    """403: the key is valid but not allowed, for example with an inactive subscription."""


class FeatureNotAvailableError(PermissionDeniedError):
    """403: the plan does not include the requested feature."""


class NotFoundError(APIError):
    """404: the item or resource is not tracked."""


class RateLimitError(APIError):
    """429: the minute or monthly quota is used up."""

    def __init__(
        self,
        message: str,
        *,
        retry_after_seconds: int | None = None,
        limit: int | None = None,
        remaining: int | None = None,
        reset_seconds: int | None = None,
        **kwargs: Any,
    ) -> None:
        super().__init__(message, **kwargs)
        self.retry_after_seconds = retry_after_seconds
        self.limit = limit
        self.remaining = remaining
        self.reset_seconds = reset_seconds


class ServerError(APIError):
    """5xx: the server failed to process the request."""


class NetworkError(SkinpricerError):
    """The request never produced an HTTP response."""


class RequestTimeoutError(NetworkError):
    """The request exceeded the configured timeout."""


class ConfigurationError(SkinpricerError):
    """The client was constructed or called with invalid arguments."""


class ParseError(SkinpricerError):
    """A successful response body could not be parsed."""


def _default_message(status: int) -> str:
    return f"Request failed with status {status}"


def _strings(values: list[Any]) -> list[str]:
    return [value for value in values if isinstance(value, str)]


def _extract(body: Any, status: int) -> tuple[str, str | None, list[str] | None, str | None]:
    """Returns the message, code, per-field messages and request id of an error body."""
    if isinstance(body, dict):
        error = body.get("error")
        if body.get("success") is False and isinstance(error, dict):
            message = error.get("message")
            message = message if isinstance(message, str) else _default_message(status)
            code = error.get("code") if isinstance(error.get("code"), str) else None
            messages = None
            details = error.get("details")
            if isinstance(details, list) and _strings(details):
                messages = _strings(details)
                message = f"{message}: {', '.join(messages)}"
            request_id = body.get("requestId")
            return message, code, messages, request_id if isinstance(request_id, str) else None
        raw = body.get("message")
        if isinstance(raw, list):
            messages = _strings(raw)
            return (", ".join(messages) if messages else _default_message(status)), None, messages, None
        if isinstance(raw, str):
            return raw, None, None, None
        if isinstance(error, str):
            return error, None, None, None
    if isinstance(body, str) and body.strip():
        return (body[:500] + "…" if len(body) > 500 else body), None, None, None
    return _default_message(status), None, None, None


# Older API versions sent the plan gate 403 with code FORBIDDEN.
_PLAN_GATE = re.compile(r"does not include access to this feature")


def error_from_response(status: int, body: Any, meta: ResponseMeta) -> SkinpricerError:
    """Builds the error for a non-2xx response."""
    message, code, messages, body_request_id = _extract(body, status)
    base: dict[str, Any] = {
        "status": status,
        "code": code,
        "request_id": meta.request_id or body_request_id,
        "response_body": body,
        "rate_limit": meta.rate_limit,
    }
    if status == 400:
        return ValidationError(message, messages=messages, **base)
    if status == 401:
        return AuthenticationError(message, **base)
    if status == 403:
        if code == "FEATURE_NOT_AVAILABLE" or _PLAN_GATE.search(message):
            return FeatureNotAvailableError(message, **base)
        return PermissionDeniedError(message, **base)
    if status == 404:
        return NotFoundError(message, **base)
    if status == 429:
        rate = meta.rate_limit
        return RateLimitError(
            message,
            retry_after_seconds=rate.retry_after_seconds,
            limit=rate.limit,
            remaining=rate.remaining,
            reset_seconds=rate.reset_seconds,
            **base,
        )
    if status >= 500:
        return ServerError(message, **base)
    return APIError(message, **base)
