"use client";

import React from "react";
import Image from "next/image";
import { FaFlag, FaClock, FaChartBar, FaCheckCircle } from "react-icons/fa";
import { TIMEFRAME_LABELS, type Timeframe, type Vehicle } from "@/store/game-store";

interface GameHUDProps {
  asset: string;
  timeframe: Timeframe;
  vehicle: Vehicle;
  progress: number;
  hasFinished: boolean;
}

const VEHICLE_LABELS: Record<Vehicle, string> = {
  bicycle: "Bicycle",
  motocross: "MotoCross",
};

const VEHICLE_IMAGES: Record<Vehicle, string> = {
  bicycle: "/Bicycle.png",
  motocross: "/MotoCross.png",
};

export default function GameHUD({
  asset,
  timeframe,
  vehicle,
  progress,
  hasFinished,
}: GameHUDProps) {
  const progressClamped = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div className="flex flex-wrap items-center gap-3" id="game-hud">
      {/* Asset badge */}
      <div
        className="glass-card flex items-center gap-2 px-4 py-2.5 !rounded-xl"
        style={{ borderColor: "rgba(34,197,94,0.2)" }}
      >
        <FaChartBar size={13} style={{ color: "#22C55E" }} />
        <span className="text-sm font-bold text-white">{asset}</span>
      </div>

      {/* Timeframe badge */}
      <div className="glass-card flex items-center gap-2 px-4 py-2.5 !rounded-xl">
        <FaClock size={12} style={{ color: "#38BDF8" }} />
        <span className="text-sm font-medium" style={{ color: "var(--color-text-muted)" }}>
          {TIMEFRAME_LABELS[timeframe]}
        </span>
      </div>

      {/* Vehicle badge */}
      <div className="glass-card flex items-center gap-2 px-3 py-1.5 !rounded-xl">
        <Image
          src={VEHICLE_IMAGES[vehicle]}
          alt={vehicle}
          width={24}
          height={24}
          className="object-contain"
        />
        <span className="text-sm font-medium" style={{ color: "var(--color-text-muted)" }}>
          {VEHICLE_LABELS[vehicle]}
        </span>
      </div>

      {/* Progress bar */}
      <div className="glass-card flex items-center gap-3 px-4 py-2.5 !rounded-xl flex-1 min-w-[160px]">
        <FaFlag
          size={12}
          style={{
            color: progressClamped >= 100 ? "#22C55E" : "var(--color-text-muted)",
          }}
        />
        <div
          className="flex-1 h-2 rounded-full overflow-hidden"
          style={{ background: "rgba(255,255,255,0.06)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${progressClamped}%`,
              background:
                progressClamped >= 100
                  ? "linear-gradient(90deg, #22C55E, #4ADE80)"
                  : "linear-gradient(90deg, #22C55E, #38BDF8)",
              boxShadow: `0 0 8px ${
                progressClamped >= 100
                  ? "rgba(34,197,94,0.5)"
                  : "rgba(56,189,248,0.3)"
              }`,
            }}
          />
        </div>
        <span
          className="text-xs font-mono font-semibold min-w-[36px] text-right"
          style={{ color: "var(--color-text-muted)" }}
        >
          {progressClamped}%
        </span>
      </div>

      {/* Finish badge */}
      {hasFinished && (
        <div
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border font-semibold text-sm animate-fade-in-up"
          style={{
            background: "rgba(34,197,94,0.1)",
            borderColor: "rgba(34,197,94,0.3)",
            color: "#22C55E",
          }}
        >
          <FaCheckCircle size={14} />
          Complete
        </div>
      )}
    </div>
  );
}
