"use client";

import React from "react";

interface SparklineChartProps {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
  showFill?: boolean;
  className?: string;
}

export default function SparklineChart({
  data,
  color = "#22C55E",
  width = 200,
  height = 60,
  strokeWidth = 2,
  showFill = true,
  className = "",
}: SparklineChartProps) {
  if (data.length < 2) {
    return (
      <div
        className={`animate-pulse rounded-lg ${className}`}
        style={{ width, height, background: "rgba(255,255,255,0.03)" }}
      />
    );
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const padding = 4;
  const chartW = width - padding * 2;
  const chartH = height - padding * 2;

  const points = data.map((value, index) => {
    const x = padding + (index / (data.length - 1)) * chartW;
    const y = padding + chartH - ((value - min) / range) * chartH;
    return { x, y };
  });

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  const fillD = `${pathD} L${points[points.length - 1].x.toFixed(1)},${height} L${points[0].x.toFixed(1)},${height} Z`;

  // Determine if trend is up or down
  const isUp = data[data.length - 1] >= data[0];
  const lineColor = color || (isUp ? "#22C55E" : "#EF4444");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id={`fill-${lineColor.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lineColor} stopOpacity="0.2" />
          <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      {showFill && (
        <path d={fillD} fill={`url(#fill-${lineColor.replace("#", "")})`} />
      )}
      <path
        d={pathD}
        fill="none"
        stroke={lineColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* End dot */}
      <circle
        cx={points[points.length - 1].x}
        cy={points[points.length - 1].y}
        r={3}
        fill={lineColor}
      />
    </svg>
  );
}

/** Loading skeleton for sparkline */
export function SparklineSkeleton({
  width = 200,
  height = 60,
  className = "",
}: {
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    <div
      className={`rounded-lg overflow-hidden ${className}`}
      style={{ width, height }}
    >
      <div
        className="w-full h-full"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.02) 75%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 1.5s infinite",
        }}
      />
    </div>
  );
}
