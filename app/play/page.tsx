"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FaArrowLeft, FaRedo, FaSpinner } from "react-icons/fa";
import type { ChartPoint, FinanceResponse } from "@/types/chart";
import { chartToTerrain, TerrainPoint } from "@/game/chartToTerrain";
import { useGameStore, getCategoryForAsset } from "@/store/game-store";
import GameCanvas from "@/components/GameCanvas";
import GameHUD from "@/components/GameHUD";

export default function PlayPage() {
  const router = useRouter();
  const { selectedAsset, selectedTimeframe, selectedVehicle, selectedCategory, reset } =
    useGameStore();

  const [terrain, setTerrain] = useState<TerrainPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [hasFinished, setHasFinished] = useState(false);

  // Redirect if nothing is selected
  useEffect(() => {
    if (!selectedAsset || !selectedTimeframe) {
      router.push("/");
    }
  }, [selectedAsset, selectedTimeframe, router]);

  // Fetch data and generate terrain
  useEffect(() => {
    if (!selectedAsset || !selectedTimeframe) return;

    const fetchAndGenerate = async () => {
      setLoading(true);
      setError(null);
      setProgress(0);
      setHasFinished(false);

      try {
        const cat = selectedCategory === "stocks" ? "stock" : (selectedCategory || getCategoryForAsset(selectedAsset).replace("stocks", "stock"));
        const res = await fetch(
          `/api/finance?category=${cat}&asset=${encodeURIComponent(selectedAsset)}&timeframe=${selectedTimeframe}`
        );

        if (!res.ok) {
          throw new Error(`API returned ${res.status}`);
        }

        const json: FinanceResponse = await res.json();

        if (!json.success) {
          throw new Error(json.error || "Unknown error");
        }

        if (!json.data || json.data.length === 0) {
          throw new Error("No data received for this asset");
        }

        const values = json.data.map((item: ChartPoint) => item.value).reverse();
        const terrainPoints = chartToTerrain(values);
        setTerrain(terrainPoints);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load track data"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAndGenerate();
  }, [selectedAsset, selectedTimeframe]);

  const handleRetry = useCallback(() => {
    setTerrain([]);
    setLoading(true);
    setError(null);
    setProgress(0);
    setHasFinished(false);

    if (!selectedAsset || !selectedTimeframe) return;

    const cat = selectedCategory === "stocks" ? "stock" : (selectedCategory || getCategoryForAsset(selectedAsset).replace("stocks", "stock"));

    fetch(
      `/api/finance?category=${cat}&asset=${encodeURIComponent(selectedAsset)}&timeframe=${selectedTimeframe}`
    )
      .then((res) => res.json())
      .then((json: FinanceResponse) => {
        if (!json.success) throw new Error(json.error);
        const values = json.data.map((item: ChartPoint) => item.value).reverse();
        setTerrain(chartToTerrain(values));
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Failed to load track data"
        )
      )
      .finally(() => setLoading(false));
  }, [selectedAsset, selectedTimeframe]);

  const handleBackToMenu = () => {
    reset();
    router.push("/");
  };

  if (!selectedAsset || !selectedTimeframe) {
    return null;
  }

  return (
    <main className="flex-1 flex flex-col min-h-screen p-4 sm:p-6 gap-4">
      {/* Top bar */}
      <div className="flex items-center justify-between max-w-7xl mx-auto w-full">
        <Link
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleBackToMenu();
          }}
          className="flex items-center gap-2 text-sm font-medium transition-colors hover:text-white"
          style={{ color: "var(--color-text-muted)" }}
          id="back-to-menu"
        >
          <FaArrowLeft size={12} />
          Back
        </Link>

        <span className="text-lg font-bold gradient-text">CycleChart</span>

        <button
          onClick={handleRetry}
          className="flex items-center gap-2 text-sm font-medium transition-colors hover:text-white px-3 py-1.5 rounded-lg border"
          style={{
            color: "var(--color-text-muted)",
            borderColor: "var(--color-border)",
            background: "rgba(255,255,255,0.03)",
          }}
          id="retry-track"
        >
          <FaRedo size={11} />
          Retry
        </button>
      </div>

      {/* HUD */}
      <div className="max-w-7xl mx-auto w-full">
        <GameHUD
          asset={selectedAsset}
          timeframe={selectedTimeframe}
          vehicle={selectedVehicle}
          progress={progress}
          hasFinished={hasFinished}
        />
      </div>

      {/* Game area — fills remaining space */}
      <div className="flex-1 flex items-center justify-center max-w-7xl mx-auto w-full">
        {loading ? (
          <div className="flex flex-col items-center gap-4 animate-fade-in">
            <FaSpinner
              size={32}
              className="animate-spin"
              style={{ color: "#22C55E" }}
            />
            <p
              className="text-lg font-medium"
              style={{ color: "var(--color-text-muted)" }}
            >
              Generating track for{" "}
              <span className="text-white font-bold">{selectedAsset}</span>...
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 text-center animate-fade-in">
            <div className="text-5xl mb-2" role="img" aria-label="Error">
              ⚠️
            </div>
            <p className="text-lg font-medium text-white">
              Failed to generate track
            </p>
            <p
              className="text-sm max-w-md"
              style={{ color: "var(--color-text-muted)" }}
            >
              {error}
            </p>
            <button onClick={handleRetry} className="btn-primary mt-4" id="error-retry">
              <FaRedo size={12} />
              Try Again
            </button>
          </div>
        ) : (
          <div className="w-full animate-fade-in-up">
            <GameCanvas
              terrain={terrain}
              vehicle={selectedVehicle}
              onProgress={setProgress}
              onFinish={() => setHasFinished(true)}
            />
          </div>
        )}
      </div>
    </main>
  );
}
