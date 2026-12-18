import type { RequestOptions } from "../http/http-client";
import type {
  ExecutionCheckParams,
  ExecutionCheckResponse,
} from "../types/execution-check";
import { BaseResource } from "./resource";

/** Execution quality of your own fills. */
export class ExecutionResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * `POST /v2/execution-check`. Pro and Enterprise: scores 1 to 2,000 fills
   * against the best cash ask or bid and the sale median around each one. A
   * fill that cannot be scored gets `unscoredReason` and the others are still
   * scored. Costs 15 rate-limit units per started 100 fills.
   */
  check(
    params: ExecutionCheckParams,
    options?: RequestOptions,
  ): Promise<ExecutionCheckResponse> {
    return this.call<ExecutionCheckResponse>(
      {
        method: "POST",
        path: "/execution-check",
        query: { game: params.game },
        body: { fills: params.fills },
      },
      options,
    );
  }
}
