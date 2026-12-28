import { GameClient } from "./game-client";
import type { Game } from "./types/games";
import { SchemaResource } from "./resources/schema";
import { type ClientConfig, resolveConfig } from "./config";
import { HttpClient } from "./http/http-client";
import { AggregationsResource } from "./resources/aggregations";
import { ArbitrageResource } from "./resources/arbitrage";
import { CatalogResource } from "./resources/catalog";
import { ExecutionResource } from "./resources/execution";
import { AttributePricesResource } from "./resources/attribute-prices";
import { Buff163Resource } from "./resources/buff163";
import { FloatPremiumResource } from "./resources/float-premium";
import { HistoryResource } from "./resources/history";
import { InventoryResource } from "./resources/inventory";
import { ItemsResource } from "./resources/items";
import { LiquidityResource } from "./resources/liquidity";
import { MarketAnalyticsResource } from "./resources/market-analytics";
import { MarketsResource } from "./resources/markets";
import { NbboResource } from "./resources/nbbo";
import { PricesResource } from "./resources/prices";
import { PopulationResource } from "./resources/population";
import { PricingResource } from "./resources/pricing";
import { RecommendationsResource } from "./resources/recommendations";
import { SalesResource } from "./resources/sales";
import { ScreenerResource } from "./resources/screener";
import { StatusResource } from "./resources/status";
import { SteamFxResource } from "./resources/steam-fx";
import { StickersResource } from "./resources/stickers";
import { UnboxingResource } from "./resources/unboxing";
import { AuctionsResource } from "./resources/auctions";

export class SkinpricerClient {
  readonly pricing: PricingResource;
  readonly history: HistoryResource;
  readonly nbbo: NbboResource;
  readonly aggregations: AggregationsResource;
  readonly items: ItemsResource;
  readonly status: StatusResource;
  readonly arbitrage: ArbitrageResource;
  readonly recommendations: RecommendationsResource;
  readonly marketAnalytics: MarketAnalyticsResource;
  readonly attributePrices: AttributePricesResource;
  readonly buff163: Buff163Resource;
  readonly floatPremium: FloatPremiumResource;
  readonly inventory: InventoryResource;
  readonly liquidity: LiquidityResource;
  readonly markets: MarketsResource;
  readonly schema: SchemaResource;
  readonly prices: PricesResource;
  readonly sales: SalesResource;
  readonly catalog: CatalogResource;
  readonly screener: ScreenerResource;
  readonly stickers: StickersResource;
  readonly population: PopulationResource;
  readonly steamFx: SteamFxResource;
  readonly execution: ExecutionResource;
  readonly unboxing: UnboxingResource;
  readonly auctions: AuctionsResource;

  /** Access the v2 endpoints supported by the selected game. */
  forGame<G extends Game>(game: G): GameClient<G> {
    return new GameClient(this.httpClient, game);
  }

  private readonly httpClient: HttpClient;

  constructor(config: ClientConfig) {
    this.httpClient = new HttpClient(resolveConfig(config));

    this.pricing = new PricingResource(this.httpClient);
    this.history = new HistoryResource(this.httpClient);
    this.nbbo = new NbboResource(this.httpClient);
    this.aggregations = new AggregationsResource(this.httpClient);
    this.items = new ItemsResource(this.httpClient);
    this.status = new StatusResource(this.httpClient);
    this.arbitrage = new ArbitrageResource(this.httpClient);
    this.recommendations = new RecommendationsResource(this.httpClient);
    this.marketAnalytics = new MarketAnalyticsResource(this.httpClient);
    this.attributePrices = new AttributePricesResource(this.httpClient);
    this.buff163 = new Buff163Resource(this.httpClient);
    this.floatPremium = new FloatPremiumResource(this.httpClient);
    this.inventory = new InventoryResource(this.httpClient);
    this.liquidity = new LiquidityResource(this.httpClient);
    this.markets = new MarketsResource(this.httpClient);
    this.schema = new SchemaResource(this.httpClient);
    this.prices = new PricesResource(this.httpClient);
    this.sales = new SalesResource(this.httpClient);
    this.catalog = new CatalogResource(this.httpClient);
    this.screener = new ScreenerResource(this.httpClient);
    this.stickers = new StickersResource(this.httpClient);
    this.population = new PopulationResource(this.httpClient);
    this.steamFx = new SteamFxResource(this.httpClient);
    this.execution = new ExecutionResource(this.httpClient);
    this.unboxing = new UnboxingResource(this.httpClient);
    this.auctions = new AuctionsResource(this.httpClient);
  }
}
