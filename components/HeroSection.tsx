"use client";

import React, { useEffect, useRef } from "react";
import { FaPlay, FaChartLine, FaBitcoin, FaExchangeAlt } from "react-icons/fa";

export default function HeroSection() {
  const scrollToAssets = () => {
    document.getElementById("assets")?.scrollIntoView({ behavior: "smooth" });
  };

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Animated chart background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let offset = 0;

    const draw = () => {
      const w = canvas.width = canvas.offsetWidth * 2;
      const h = canvas.height = canvas.offsetHeight * 2;
      ctx.clearRect(0, 0, w, h);

      // Draw multiple flowing chart lines
      const lines = [
        { amplitude: 40, frequency: 0.008, speed: 0.3, opacity: 0.08, yOffset: 0.5 },
        { amplitude: 60, frequency: 0.005, speed: 0.2, opacity: 0.05, yOffset: 0.45 },
        { amplitude: 30, frequency: 0.012, speed: 0.4, opacity: 0.06, yOffset: 0.55 },
      ];

      lines.forEach((line) => {
        ctx.beginPath();
        const baseY = h * line.yOffset;

        for (let x = 0; x < w; x += 2) {
          const y =
            baseY +
            Math.sin((x + offset * line.speed) * line.frequency) * line.amplitude +
            Math.sin((x + offset * line.speed * 0.7) * line.frequency * 2.3) * (line.amplitude * 0.4);

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const gradient = ctx.createLinearGradient(0, 0, w, 0);
        gradient.addColorStop(0, `rgba(34, 197, 94, 0)`);
        gradient.addColorStop(0.3, `rgba(34, 197, 94, ${line.opacity})`);
        gradient.addColorStop(0.7, `rgba(56, 189, 248, ${line.opacity})`);
        gradient.addColorStop(1, `rgba(56, 189, 248, 0)`);

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Fill area below the line
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();

        const fillGradient = ctx.createLinearGradient(0, baseY, 0, h);
        fillGradient.addColorStop(0, `rgba(34, 197, 94, ${line.opacity * 0.5})`);
        fillGradient.addColorStop(1, `rgba(34, 197, 94, 0)`);
        ctx.fillStyle = fillGradient;
        ctx.fill();
      });

      offset += 1;
      animationId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <section className="relative overflow-hidden">
      {/* Animated chart canvas background */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ opacity: 0.8 }}
      />

      {/* Gradient overlays */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 60% 50% at 50% 40%, rgba(34,197,94,0.08) 0%, transparent 100%)"
      }} />
      <div className="absolute top-0 left-0 right-0 h-20 pointer-events-none" style={{
        background: "linear-gradient(180deg, #0B0F19 0%, transparent 100%)"
      }} />

      {/* Content */}
      <div className="relative z-10 px-6 pt-16 pb-10">
        <div className="max-w-5xl mx-auto">
          {/* Navbar-style top */}
          <div className="flex items-center justify-between mb-16 animate-fade-in">
            <div className="flex items-center gap-2.5">
              <svg width="32" height="32" viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="22" stroke="url(#hLogoG)" strokeWidth="2.5" fill="none" />
                <path d="M12 30 L18 22 L24 26 L30 16 L36 20" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <circle cx="36" cy="20" r="3" fill="#38BDF8" />
                <defs>
                  <linearGradient id="hLogoG" x1="0" y1="0" x2="48" y2="48">
                    <stop offset="0%" stopColor="#22C55E" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="text-lg font-bold tracking-tight gradient-text">CycleChart</span>
            </div>

            <div className="hidden sm:flex items-center gap-1 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>
              <span className="px-2 py-1 rounded-md" style={{ background: "rgba(255,255,255,0.04)" }}>
                Real-time Data
              </span>
              <span className="px-2 py-1 rounded-md" style={{ background: "rgba(255,255,255,0.04)" }}>
                14 Assets
              </span>
              <span className="px-2 py-1 rounded-md" style={{ background: "rgba(255,255,255,0.04)" }}>
                3 Markets
              </span>
            </div>
          </div>

          {/* Hero content — left aligned for a professional feel */}
          <div className="max-w-2xl">
            {/* Badge */}
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-6 animate-fade-in-up"
              style={{
                background: "rgba(34,197,94,0.1)",
                border: "1px solid rgba(34,197,94,0.2)",
                color: "#22C55E",
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
              Live Market Data Powered
            </div>

            {/* Headline */}
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-5 leading-[1.1] animate-fade-in-up"
              style={{ animationDelay: "0.1s", opacity: 0 }}
            >
              Turn Real Charts
              <br />
              Into <span className="gradient-text">Playable Tracks</span>
            </h1>

            {/* Subtitle */}
            <p
              className="text-base sm:text-lg mb-8 leading-relaxed max-w-lg animate-fade-in-up"
              style={{
                animationDelay: "0.2s",
                opacity: 0,
                color: "var(--color-text-muted)",
              }}
            >
              Pick any stock, crypto, or currency pair. We transform its price history
              into a terrain track you can ride with a bicycle or motocross.
            </p>

            {/* CTA + stats row */}
            <div
              className="flex flex-wrap items-center gap-5 animate-fade-in-up"
              style={{ animationDelay: "0.3s", opacity: 0 }}
            >
              <button
                onClick={scrollToAssets}
                className="btn-primary"
                id="cta-start"
              >
                <FaPlay size={12} />
                Start Riding
              </button>

              <div className="flex items-center gap-4">
                {[
                  { icon: <FaChartLine size={14} />, label: "Stocks", color: "#22C55E" },
                  { icon: <FaBitcoin size={14} />, label: "Crypto", color: "#F59E0B" },
                  { icon: <FaExchangeAlt size={14} />, label: "Forex", color: "#38BDF8" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-1.5 text-xs font-medium"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    <span style={{ color: item.color }}>{item.icon}</span>
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom separator — smooth transition to content */}
      <div className="relative z-10 h-[1px]" style={{
        background: "linear-gradient(90deg, transparent, rgba(34,197,94,0.2), rgba(56,189,248,0.2), transparent)"
      }} />
    </section>
  );
}
