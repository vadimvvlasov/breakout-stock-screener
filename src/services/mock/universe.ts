import type { Exchange } from "@/lib/screener/types";
import type { MockStock, Profile } from "./generate";

interface Row {
  ticker: string;
  name: string;
  exchange: Exchange;
  sector: string;
  sectorEtf: string;
  industry: string;
  industryEtf: string | null;
  profile: Profile;
  price: number;
  baseWeeks: number;
  depth: number;
}

// Fictional companies: the mock universe must never be mistaken for real quotes.
const ROWS: Array<Row> = [
  { ticker: "NVLX", name: "Novalux Semiconductor", exchange: "NASDAQ", sector: "Information Technology", sectorEtf: "XLK", industry: "Semiconductors", industryEtf: "SMH", profile: "pre-breakout", price: 142, baseWeeks: 22, depth: 0.18 },
  { ticker: "QRSA", name: "Quarsa Cloud Systems", exchange: "NASDAQ", sector: "Information Technology", sectorEtf: "XLK", industry: "Software", industryEtf: "IGV", profile: "pre-breakout", price: 88, baseWeeks: 30, depth: 0.21 },
  { ticker: "HELM", name: "Helmford Industries", exchange: "NYSE", sector: "Industrials", sectorEtf: "XLI", industry: "Aerospace & Defense", industryEtf: "ITA", profile: "pre-breakout", price: 64, baseWeeks: 18, depth: 0.15 },
  { ticker: "VRDX", name: "Veridex Therapeutics", exchange: "NASDAQ", sector: "Health Care", sectorEtf: "XLV", industry: "Biotechnology", industryEtf: "XBI", profile: "pre-breakout", price: 47, baseWeeks: 26, depth: 0.22 },
  { ticker: "BRKN", name: "Brakken Energy Services", exchange: "NYSE", sector: "Energy", sectorEtf: "XLE", industry: "Oil Services", industryEtf: "OIH", profile: "pre-breakout", price: 39, baseWeeks: 16, depth: 0.16 },
  { ticker: "MOSA", name: "Mosaic Payments", exchange: "NYSE", sector: "Financials", sectorEtf: "XLF", industry: "Transaction Processing", industryEtf: null, profile: "pre-breakout", price: 121, baseWeeks: 34, depth: 0.19 },
  { ticker: "LYRA", name: "Lyra Media Group", exchange: "NASDAQ", sector: "Communication Services", sectorEtf: "XLC", industry: "Interactive Media", industryEtf: null, profile: "breakout-watch", price: 73, baseWeeks: 20, depth: 0.17 },
  { ticker: "TRVN", name: "Trevan Robotics", exchange: "NASDAQ", sector: "Industrials", sectorEtf: "XLI", industry: "Machinery", industryEtf: null, profile: "breakout-watch", price: 56, baseWeeks: 24, depth: 0.2 },
  { ticker: "CALD", name: "Caldera Outdoor", exchange: "NYSE", sector: "Consumer Discretionary", sectorEtf: "XLY", industry: "Leisure Products", industryEtf: null, profile: "confirmed", price: 34, baseWeeks: 19, depth: 0.18 },
  { ticker: "OPTX", name: "Optix Photonics", exchange: "NASDAQ", sector: "Information Technology", sectorEtf: "XLK", industry: "Semiconductors", industryEtf: "SMH", profile: "confirmed", price: 210, baseWeeks: 28, depth: 0.2 },
  { ticker: "GRNT", name: "Granite Regional Bancorp", exchange: "NYSE", sector: "Financials", sectorEtf: "XLF", industry: "Regional Banks", industryEtf: "KRE", profile: "deep-base", price: 44, baseWeeks: 26, depth: 0.38 },
  { ticker: "PLMR", name: "Palmer Retail", exchange: "NYSE", sector: "Consumer Discretionary", sectorEtf: "XLY", industry: "Specialty Retail", industryEtf: "XRT", profile: "no-uptrend", price: 28, baseWeeks: 22, depth: 0.17 },
  { ticker: "SOLN", name: "Solenne Biosciences", exchange: "NASDAQ", sector: "Health Care", sectorEtf: "XLV", industry: "Biotechnology", industryEtf: "XBI", profile: "low-in-range", price: 61, baseWeeks: 24, depth: 0.2 },
  { ticker: "TINY", name: "Tinyworks Labs", exchange: "NASDAQ", sector: "Information Technology", sectorEtf: "XLK", industry: "Software", industryEtf: "IGV", profile: "illiquid", price: 4.2, baseWeeks: 20, depth: 0.18 },
  { ticker: "XLKX", name: "Tech Momentum ETF", exchange: "NYSE", sector: "Information Technology", sectorEtf: "XLK", industry: "ETF", industryEtf: null, profile: "etf", price: 95, baseWeeks: 20, depth: 0.12 },
];

export const MOCK_UNIVERSE: Array<MockStock> = ROWS.map((row, i) => ({
  info: {
    ticker: row.ticker,
    name: row.name,
    exchange: row.exchange,
    sector: row.sector,
    sectorEtf: row.sectorEtf,
    industry: row.industry,
    industryEtf: row.industryEtf,
    isEtf: row.profile === "etf",
  },
  profile: row.profile,
  seed: 1000 + i * 37,
  price: row.price,
  baseWeeks: row.baseWeeks,
  depth: row.depth,
}));

export const BENCHMARK_TICKERS = ["SPY", "XLK", "XLI", "XLV", "XLE", "XLF", "XLC", "XLY", "SMH", "IGV", "ITA", "XBI", "OIH", "KRE", "XRT"];
