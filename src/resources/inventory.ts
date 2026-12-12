import type { RequestOptions } from "../http/http-client";
import type { CopyInput, CopyValuationResponse } from "../types/inventory";
import { BaseResource } from "./resource";

/** CS2 inventory valuation. */
export class InventoryResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * `POST /v2/inventory/copies`: prices 1 to 200 exact CS2 copies by float,
   * paint seed and phase. An entry that cannot be priced gets its own error
   * and the others are still priced.
   */
  valueCopies(
    copies: readonly CopyInput[],
    options?: RequestOptions,
  ): Promise<CopyValuationResponse> {
    return this.call<CopyValuationResponse>(
      { method: "POST", path: "/inventory/copies", body: { copies } },
      options,
    );
  }
}
