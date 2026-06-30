"use client";

import React, { useState } from "react";
import HeroSection from "@/components/HeroSection";
import AssetCard from "@/components/AssetCard";
import AssetModal from "@/components/AssetModal";
import { FaChartLine, FaBitcoin, FaExchangeAlt } from "react-icons/fa";
import { ASSETS, CATEGORY_COLORS, type Category } from "@/store/game-store";

const SECTIONS: {
  id: Category;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "stocks", label: "Stocks", icon: <FaChartLine size={18} /> },
  { id: "crypto", label: "Crypto", icon: <FaBitcoin size={18} /> },
  { id: "currency", label: "Currency", icon: <FaExchangeAlt size={18} /> },
];

export default function Home() {
  const [modalAsset, setModalAsset] = useState<string | null>(null);

  return (
    <main className="flex-1">
      <HeroSection />

      {/* Assets Section — per-asset cards grouped by category */}
      <section id="assets" className="px-6 pt-8 pb-16 max-w-6xl mx-auto w-full">
        <h2 className="text-center text-2xl sm:text-3xl font-bold mb-2 tracking-tight">
          Choose Your <span className="gradient-text">Track</span>
        </h2>
        <p
          className="text-center mb-8 max-w-md mx-auto text-sm"
          style={{ color: "var(--color-text-muted)" }}
        >
          Pick any asset to ride its chart as a terrain track.
        </p>

        <div className="space-y-8">
          {SECTIONS.map((section) => {
            const color = CATEGORY_COLORS[section.id];
            const assets = ASSETS[section.id];

            return (
              <div key={section.id}>
                {/* Category header */}
                <div className="flex items-center gap-3 mb-5">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: `${color}15`, color }}
                  >
                    {section.icon}
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    {section.label}
                  </h3>
                  <div
                    className="flex-1 h-[1px]"
                    style={{
                      background: `linear-gradient(90deg, ${color}30, transparent)`,
                    }}
                  />
                </div>

                {/* Asset grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {assets.map((symbol) => (
                    <AssetCard
                      key={symbol}
                      symbol={symbol}
                      category={section.id === "stocks" ? "stock" : section.id}
                      color={color}
                      onClick={() => setModalAsset(symbol)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer
        className="text-center py-10 border-t"
        style={{ borderColor: "var(--color-border)" }}
      >
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
          CycleChart &mdash; Built with Next.js
        </p>
      </footer>

      {/* Asset Modal */}
      {modalAsset && (
        <AssetModal
          asset={modalAsset}
          onClose={() => setModalAsset(null)}
        />
      )}
    </main>
  );
}
