import { SkinpricerError } from "./base";

/** The request never produced an HTTP response (DNS, connection, fetch threw). */
export class NetworkError extends SkinpricerError {
  override name = "NetworkError";
}

/** The request exceeded the configured timeout. */
export class TimeoutError extends NetworkError {
  override name = "TimeoutError";
}

/** The client was constructed or invoked with invalid configuration. */
export class ConfigurationError extends SkinpricerError {
  override name = "ConfigurationError";
}

/** A successful (2xx) response body could not be parsed as JSON. */
export class ParseError extends SkinpricerError {
  override name = "ParseError";
}
