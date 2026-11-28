import { ConfigurationError } from "./errors/network-errors";
import type { HttpClient } from "./http/http-client";
import { GameHistoryResource } from "./resources/history";
import { ItemSearchResource } from "./resources/items";
import { ItemLiquidityResource } from "./resources/liquidity";
import { MarketsResource } from "./resources/markets";
import { GameNbboResource } from "./resources/nbbo";
import { GamePricingResource } from "./resources/pricing";
import { SchemaResource } from "./resources/schema";
import type { Game } from "./types/games";
import type { LiquidityMarketForGame } from "./types/liquidity";

/** Game-scoped v2 resources. Construct with `client.forGame(game)`. */
export class GameClient<G extends Game> {
  readonly pricing: GamePricingResource;
  readonly history: GameHistoryResource;
  readonly items: ItemSearchResource;
  readonly nbbo: GameNbboResource;
  readonly liquidity: ItemLiquidityResource<LiquidityMarketForGame<G>>;
  readonly schema: SchemaResource;
  readonly markets: MarketsResource;

  constructor(
    http: HttpClient,
    readonly game: G,
  ) {
    if (game !== "cs2" && game !== "rust") {
      throw new ConfigurationError('The game must be "cs2" or "rust".');
    }
    this.pricing = new GamePricingResource(http, game);
    this.history = new GameHistoryResource(http, game);
    this.items = new ItemSearchResource(http, game);
    this.nbbo = new GameNbboResource(http, game);
    this.liquidity = new ItemLiquidityResource(http, game);
    this.schema = new SchemaResource(http, game);
    this.markets = new MarketsResource(http, game);
  }
}
