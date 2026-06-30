import { create } from "zustand";

export type Category = "stocks" | "crypto" | "currency";
export type Timeframe = "5d" | "1m" | "6m";
export type Vehicle = "bicycle" | "motocross";

export const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  "5d": "5 Days",
  "1m": "1 Month",
  "6m": "6 Months",
};

export const ASSETS: Record<Category, string[]> = {
  stocks: ["NVDA", "AAPL", "MSFT", "TSLA", "AMZN"],
  crypto: ["BTC", "ETH", "SOL", "DOGE", "BNB"],
  currency: ["USD/IDR", "EUR/USD", "GBP/USD", "USD/JPY"],
};

export const CATEGORY_LABELS: Record<Category, string> = {
  stocks: "Stocks",
  crypto: "Crypto",
  currency: "Currency",
};

export const CATEGORY_COLORS: Record<Category, string> = {
  stocks: "#22C55E",
  crypto: "#F59E0B",
  currency: "#38BDF8",
};

/** Determine which category an asset belongs to */
export function getCategoryForAsset(asset: string): Category {
  for (const [cat, assets] of Object.entries(ASSETS)) {
    if (assets.includes(asset)) return cat as Category;
  }
  return "stocks";
}

interface GameStore {
  selectedCategory: Category | null;
  selectedAsset: string | null;
  selectedTimeframe: Timeframe | null;
  selectedVehicle: Vehicle;

  setCategory: (category: Category | null) => void;
  setAsset: (asset: string | null) => void;
  setTimeframe: (timeframe: Timeframe | null) => void;
  setVehicle: (vehicle: Vehicle) => void;
  reset: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  selectedCategory: null,
  selectedAsset: null,
  selectedTimeframe: null,
  selectedVehicle: "bicycle",

  setCategory: (category) =>
    set({ selectedCategory: category, selectedAsset: null, selectedTimeframe: null }),
  setAsset: (asset) => set({ selectedAsset: asset }),
  setTimeframe: (timeframe) => set({ selectedTimeframe: timeframe }),
  setVehicle: (vehicle) => set({ selectedVehicle: vehicle }),
  reset: () =>
    set({
      selectedCategory: null,
      selectedAsset: null,
      selectedTimeframe: null,
      selectedVehicle: "bicycle",
    }),
}));
