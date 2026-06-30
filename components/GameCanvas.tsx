"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { TerrainPoint } from "@/game/chartToTerrain";
import { getTerrainHeight } from "@/game/getTerrainHeight";
import type { Vehicle } from "@/store/game-store";
import { FaChevronLeft, FaChevronRight, FaRedo } from "react-icons/fa";

interface GameCanvasProps {
  terrain: TerrainPoint[];
  vehicle: Vehicle;
  onProgress?: (progress: number) => void;
  onFinish?: () => void;
}

const VEHICLE_IMAGES: Record<Vehicle, string> = {
  bicycle: "/Bicycle.png",
  motocross: "/MotoCross.png",
};

// Physics tuning per vehicle — motocross is faster & heavier, bicycle is lighter
const VEHICLE_PHYSICS: Record<
  Vehicle,
  {
    accel: number;
    friction: number;
    slopeMultiplier: number;
    maxSpeed: number;
    gravity: number;
    mass: number;
  }
> = {
  bicycle: {
    accel: 0.38,
    friction: 0.975,
    slopeMultiplier: 1.0,
    maxSpeed: 6.5,
    gravity: 0.35,
    mass: 0.7,
  },
  motocross: {
    accel: 0.55,
    friction: 0.98,
    slopeMultiplier: 0.65,
    maxSpeed: 10.5,
    gravity: 0.42,
    mass: 1.1,
  },
};

const SVG_HEIGHT = 500;
const VEHICLE_SIZE = 64;

export default function GameCanvas({
  terrain,
  vehicle,
  onProgress,
  onFinish,
}: GameCanvasProps) {
  // Movement state
  const [playerX, setPlayerX] = useState(0);
  const [playerY, setPlayerY] = useState(0); // actual Y position (may differ from terrain when airborne)
  const [velocityX, setVelocityX] = useState(0);
  const [velocityY, setVelocityY] = useState(0); // vertical velocity for gravity
  const [isAirborne, setIsAirborne] = useState(false);
  const [isMovingRight, setIsMovingRight] = useState(false);
  const [isMovingLeft, setIsMovingLeft] = useState(false);
  const [cameraX, setCameraX] = useState(0);
  const [hasFinished, setHasFinished] = useState(false);
  const [nosEnergy, setNosEnergy] = useState(100);
  const [isSprinting, setIsSprinting] = useState(false);
  const [isCrashed, setIsCrashed] = useState(false);
  const [airborneRotation, setAirborneRotation] = useState(0);
  const [flipCombo, setFlipCombo] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1200);

  // Use refs for physics values to avoid stale closures in the game loop
  const stateRef = useRef({
    playerX: 0,
    playerY: 0,
    velocityX: 0,
    velocityY: 0,
    isAirborne: false,
    isMovingRight: false,
    isMovingLeft: false,
    isSprinting: false,
    nosEnergy: 100,
    isCrashed: false,
    airborneRotation: 0,
    takeoffAngle: 0,
    flipsCounted: 0,
    hasFinished: false,
  });

  // Keep refs in sync
  useEffect(() => {
    stateRef.current.isMovingRight = isMovingRight;
    stateRef.current.isMovingLeft = isMovingLeft;
    stateRef.current.isSprinting = isSprinting;
  }, [isMovingRight, isMovingLeft, isSprinting]);

  // Keep hasFinished ref in sync — critical for physics loop stale closure fix
  useEffect(() => {
    stateRef.current.hasFinished = hasFinished;
  }, [hasFinished]);

  const physics = VEHICLE_PHYSICS[vehicle];
  const finishX = terrain.length > 0 ? terrain[terrain.length - 1].x : 0;

  // Measure container width
  useEffect(() => {
    const measure = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Set player to start position when terrain loads
  useEffect(() => {
    if (terrain.length > 0) {
      const startX = terrain[0].x;
      const startY = getTerrainHeight(startX, terrain);
      setPlayerX(startX);
      setPlayerY(startY);
      setVelocityX(0);
      setVelocityY(0);
      setIsAirborne(false);
      setHasFinished(false);
      setNosEnergy(100);
      setIsSprinting(false);
      setIsCrashed(false);
      setAirborneRotation(0);
      setFlipCombo(null);

      stateRef.current = {
        playerX: startX,
        playerY: startY,
        velocityX: 0,
        velocityY: 0,
        isAirborne: false,
        isMovingRight: false,
        isMovingLeft: false,
        isSprinting: false,
        nosEnergy: 100,
        isCrashed: false,
        airborneRotation: 0,
        takeoffAngle: 0,
        flipsCounted: 0,
        hasFinished: false,
      };
    }
  }, [terrain]);

  // Restart function
  const handleReset = useCallback(() => {
    if (terrain.length > 0) {
      const startX = terrain[0].x;
      const startY = getTerrainHeight(startX, terrain);
      setPlayerX(startX);
      setPlayerY(startY);
      setVelocityX(0);
      setVelocityY(0);
      setIsAirborne(false);
      setHasFinished(false);
      setNosEnergy(100);
      setIsSprinting(false);
      setIsCrashed(false);
      setAirborneRotation(0);
      setFlipCombo(null);

      stateRef.current = {
        playerX: startX,
        playerY: startY,
        velocityX: 0,
        velocityY: 0,
        isAirborne: false,
        isMovingRight: false,
        isMovingLeft: false,
        isSprinting: false,
        nosEnergy: 100,
        isCrashed: false,
        airborneRotation: 0,
        takeoffAngle: 0,
        flipsCounted: 0,
        hasFinished: false,
      };
    }
  }, [terrain]);

  // Keyboard handlers — blocked when finished or crashed
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (stateRef.current.hasFinished || stateRef.current.isCrashed) return;
      if (event.key === "d" || event.key === "ArrowRight") setIsMovingRight(true);
      if (event.key === "a" || event.key === "ArrowLeft") setIsMovingLeft(true);
      if (event.key === "Shift" || event.code === "ShiftLeft") setIsSprinting(true);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "d" || event.key === "ArrowRight") setIsMovingRight(false);
      if (event.key === "a" || event.key === "ArrowLeft") setIsMovingLeft(false);
      if (event.key === "Shift" || event.code === "ShiftLeft") setIsSprinting(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // ── Main physics loop with gravity ──
  useEffect(() => {
    if (terrain.length === 0) return;

    const interval = setInterval(() => {
      const s = stateRef.current;
      const { accel, friction, slopeMultiplier, maxSpeed, gravity, mass } = physics;

      // ── GAME FREEZE: stop all simulation when finished or crashed ──
      if (s.hasFinished) return;

      // ── Crash / Ragdoll tumbling ──
      if (s.isCrashed) {
        s.velocityX *= 0.95;
        s.velocityY += gravity * 1.5; // fall rapidly
        s.playerY += s.velocityY;
        s.playerX += s.velocityX;
        s.airborneRotation += 12; // fast spin out

        setPlayerX(s.playerX);
        setPlayerY(s.playerY);
        setVelocityX(s.velocityX);
        setVelocityY(s.velocityY);
        setAirborneRotation(s.airborneRotation);
        return;
      }

      // ── NOS / Sprint Logic ──
      const hasBoost = s.isSprinting && s.nosEnergy > 0 && (s.isMovingRight || s.isMovingLeft || Math.abs(s.velocityX) > 0.5);
      
      if (hasBoost) {
        s.nosEnergy = Math.max(0, s.nosEnergy - 0.4);
      } else {
        s.nosEnergy = Math.min(100, s.nosEnergy + 0.15);
      }

      const currentAccel = hasBoost ? accel * 1.8 : accel;
      const currentMaxSpeed = hasBoost ? maxSpeed * 1.5 : maxSpeed;

      // ── Horizontal movement ──
      let vx = s.velocityX;
      if (s.isMovingRight) vx += currentAccel;
      if (s.isMovingLeft) vx -= currentAccel;

      // Slope effect (only when grounded)
      if (!s.isAirborne) {
        const currentTY = getTerrainHeight(s.playerX, terrain);
        const aheadTY = getTerrainHeight(s.playerX + 5, terrain);
        const slope = (aheadTY - currentTY) / 5;
        vx += slope * slopeMultiplier;
      }

      // Friction (less friction when airborne)
      vx *= s.isAirborne ? 0.995 : friction;

      // Clamp to max speed
      vx = Math.max(-currentMaxSpeed, Math.min(currentMaxSpeed, vx));
      if (Math.abs(vx) < 0.01) vx = 0;

      // Update X position
      let newX = s.playerX + vx;

      // ── Boundary Wall at Finish ──
      const wallX = finishX + 100;
      if (newX >= wallX) {
        // Just stop at the wall - never crash into it
        vx = 0;
        newX = wallX;
      }

      // Check left edge boundary fall-off
      if (newX < terrain[0].x - 30) {
        s.isCrashed = true;
        setIsCrashed(true);
        s.velocityY = 1;
        s.velocityX = -1.5;
      }

      // ── Vertical movement (gravity) ──
      const terrainAtNewX = getTerrainHeight(newX, terrain);
      let vy = s.velocityY;
      let newY = s.playerY;
      let airborne = s.isAirborne;

      if (airborne) {
        // Airborne rotation tilt controls
        if (s.isMovingLeft) {
          s.airborneRotation -= 4.5;
        }
        if (s.isMovingRight) {
          s.airborneRotation += 4.5;
        }

        // Track flip combo
        const totalRot = s.airborneRotation - s.takeoffAngle;
        const currentFlips = Math.floor(Math.abs(totalRot) / 360);
        if (currentFlips > s.flipsCounted) {
          s.flipsCounted = currentFlips;
          const direction = totalRot > 0 ? "FRONTFLIP" : "BACKFLIP";
          const multiplier = currentFlips > 1 ? ` x${currentFlips}` : "";
          setFlipCombo(`${direction}${multiplier}! ⚡ +30% NOS`);
          
          // Reward NOS
          s.nosEnergy = Math.min(100, s.nosEnergy + 30);
          
          setTimeout(() => {
            setFlipCombo((prev) => (prev?.includes(direction) ? null : prev));
          }, 2000);
        }

        // Apply gravity (heavier vehicle = stronger pull)
        vy += gravity * mass;

        // Update Y
        newY += vy;

        // Check ground collision
        if (newY >= terrainAtNewX) {
          newY = terrainAtNewX;
          
          // Landing crash check (alignment with terrain slope)
          const landingSlopeAngle = Math.atan2(
            getTerrainHeight(newX + 10, terrain) - terrainAtNewX,
            10
          ) * (180 / Math.PI);
          
          // Compute absolute angle difference in (-180, 180]
          const rawDiff = Math.abs(s.airborneRotation - landingSlopeAngle) % 360;
          const diff = rawDiff > 180 ? 360 - rawDiff : rawDiff;

          if (diff > 85) {
            // Landed poorly — crash! (only before finish)
            s.isCrashed = true;
            setIsCrashed(true);
            vy = -3.5;
            vx = vx * 0.3;
          } else {
            // Safe landing!
            s.airborneRotation = landingSlopeAngle;
            vy = 0;
            airborne = false;
          }
        }
      } else {
        // On ground — follow terrain
        const expectedTerrainY = terrainAtNewX;
        const requiredVy = expectedTerrainY - s.playerY;
        const prevVy = s.velocityY; // vertical velocity from previous frame

        // Takeoff projection:
        const projectedY = s.playerY + prevVy;
        const launchDelta = expectedTerrainY - projectedY;

        // Dynamic launch threshold based on speed. Increased to prevent micro-bouncing on jagged charts.
        const speed = Math.abs(vx);
        const launchThreshold = Math.max(1.5, 4.0 - (speed / maxSpeed) * 2.0);

        // We launch if:
        // 1. The terrain drops below our projected momentum path (launchDelta > launchThreshold)
        // 2. Or the terrain drops away instantly (requiredVy > 2)
        // AND we have sufficient forward speed
        if ((launchDelta > launchThreshold && Math.abs(vx) > 2.0) || (requiredVy > 2 && Math.abs(vx) > 2.0)) {
          airborne = true;
          
          // Add a launch kick based on upward momentum and horizontal speed factor
          const speedFactor = Math.min(1.5, Math.abs(vx) / maxSpeed);
          let slopeKick = 0;
          if (prevVy < 0) {
            // Uphill launch kick: give more upward pop when going faster
            slopeKick = prevVy * (0.25 + speedFactor * 0.35);
          } else if (requiredVy > 2) {
            // Ledge drop off — pop slightly upward for extra air time
            vy = -speedFactor * 1.5;
          }
          
          vy = prevVy + slopeKick;
          newY = s.playerY + vy;
          
          // Save takeoff state for flip tracking
          const takeoffAngle = Math.atan2(
            getTerrainHeight(s.playerX + 10, terrain) - getTerrainHeight(s.playerX, terrain),
            10
          ) * (180 / Math.PI);
          
          s.takeoffAngle = takeoffAngle;
          s.airborneRotation = takeoffAngle;
          s.flipsCounted = 0;
        } else {
          // Stick to terrain
          newY = expectedTerrainY;
          vy = requiredVy; // Store actual vertical velocity
          
          // Smoothly rotate to match terrain slope (lerp)
          const targetAngle = Math.atan2(
            getTerrainHeight(newX + 10, terrain) - expectedTerrainY,
            10
          ) * (180 / Math.PI);
          
          // Handle wrap-around for lerp if somehow angle diff is huge
          let angleDiff = targetAngle - s.airborneRotation;
          if (angleDiff > 180) angleDiff -= 360;
          if (angleDiff < -180) angleDiff += 360;
          
          s.airborneRotation += angleDiff * 0.25; // Smooth interpolation
        }
      }

      // Save state
      s.playerX = newX;
      s.playerY = newY;
      s.velocityX = vx;
      s.velocityY = vy;
      s.isAirborne = airborne;

      // Update React state for rendering
      setPlayerX(newX);
      setPlayerY(newY);
      setVelocityX(vx);
      setVelocityY(vy);
      setIsAirborne(airborne);
      setNosEnergy(s.nosEnergy);
      setAirborneRotation(s.airborneRotation);
    }, 16);

    return () => clearInterval(interval);
  }, [terrain, physics]);

  // Camera follow
  useEffect(() => {
    const targetCameraX = Math.max(0, playerX - containerWidth / 3);
    setCameraX((prev) => prev + (targetCameraX - prev) * 0.1);
  }, [playerX, containerWidth]);

  // Progress & finish detection
  const reportProgress = useCallback(() => {
    if (finishX <= 0) return;
    const startX = terrain.length > 0 ? terrain[0].x : 0;
    const progress = Math.min(
      100,
      Math.max(0, ((playerX - startX) / (finishX - startX)) * 100)
    );
    onProgress?.(progress);

    if (playerX >= finishX && !hasFinished) {
      setHasFinished(true);
      onFinish?.();
    }
  }, [playerX, finishX, hasFinished, onProgress, onFinish, terrain]);

  useEffect(() => {
    reportProgress();
  }, [reportProgress]);

  // Use smoothed rotation from physics loop directly
  const displayAngle = airborneRotation;

  // Build SVG path
  const path = terrain
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`)
    .join(" ");

  const fillPath =
    terrain.length > 0
      ? `${path} L${terrain[terrain.length - 1].x},${SVG_HEIGHT} L${terrain[0].x},${SVG_HEIGHT} Z`
      : "";

  const svgWidth = Math.max(containerWidth, finishX + 400);

  // Touch handlers
  const handleTouchStart = (direction: "left" | "right") => {
    if (direction === "left") setIsMovingLeft(true);
    if (direction === "right") setIsMovingRight(true);
  };
  const handleTouchEnd = (direction: "left" | "right") => {
    if (direction === "left") setIsMovingLeft(false);
    if (direction === "right") setIsMovingRight(false);
  };

  return (
    <div className="relative">
      {/* Game viewport */}
      <div
        ref={containerRef}
        className="w-full overflow-hidden relative"
        style={{
          height: SVG_HEIGHT,
          background: "linear-gradient(180deg, #070B14 0%, #0B0F19 40%, #0F1422 100%)",
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        {/* Desktop control hints */}
        <div
          className="absolute top-4 left-4 z-10 hidden sm:flex gap-2 animate-fade-in"
          style={{ animationDelay: "0.5s" }}
        >
          <kbd className="px-2 py-1 rounded-lg text-xs font-mono border" style={{ background: "rgba(255,255,255,0.05)", borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}>
            A / ←
          </kbd>
          <kbd className="px-2 py-1 rounded-lg text-xs font-mono border" style={{ background: "rgba(255,255,255,0.05)", borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}>
            D / →
          </kbd>
          <span className="text-xs self-center" style={{ color: "var(--color-text-muted)" }}>to move</span>
          <kbd className="px-2 py-1 rounded-lg text-xs font-mono border ml-2" style={{ background: "rgba(255,255,255,0.05)", borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}>
            L Shift
          </kbd>
          <span className="text-xs self-center" style={{ color: "var(--color-text-muted)" }}>for NOS boost</span>
        </div>

        {/* Airborne indicator */}
        {isAirborne && (
          <div className="absolute top-4 right-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg animate-fade-in" style={{ background: "rgba(251,191,36,0.15)", border: "1px solid rgba(251,191,36,0.3)" }}>
            <span className="text-xs font-bold" style={{ color: "#FBBF24" }}>🚀 AIRBORNE!</span>
          </div>
        )}

        {/* Stats dashboard (Speed + NOS) */}
        {(() => {
          const isNosActive = isSprinting && nosEnergy > 0 && (isMovingRight || isMovingLeft || Math.abs(velocityX) > 0.5);
          return (
            <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2.5 p-3.5 rounded-xl backdrop-blur-md" style={{ background: "rgba(7,11,20,0.85)", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 4px 20px rgba(0,0,0,0.4)" }}>
              {/* Speed meter */}
              <div className="flex items-center justify-between gap-3 min-w-[160px]">
                <span className="text-[10px] font-bold tracking-wider" style={{ color: "var(--color-text-muted)" }}>SPEED</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-white min-w-[48px] text-right">
                    {Math.abs(velocityX * 10).toFixed(0)} <span className="text-[9px] text-gray-400">KM/H</span>
                  </span>
                  <div className="w-20 h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{
                        width: `${Math.min(100, (Math.abs(velocityX) / (physics.maxSpeed * 1.5)) * 100)}%`,
                        background: isNosActive
                          ? "linear-gradient(90deg, #06B6D4, #38BDF8)"
                          : Math.abs(velocityX) > physics.maxSpeed * 0.8
                          ? "linear-gradient(90deg, #F59E0B, #EF4444)"
                          : "linear-gradient(90deg, #22C55E, #38BDF8)",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* NOS meter */}
              <div className="flex items-center justify-between gap-3 min-w-[160px]">
                <span className="text-[10px] font-bold tracking-wider flex items-center gap-1" style={{ color: isNosActive ? "#06B6D4" : "var(--color-text-muted)" }}>
                  ⚡ NOS
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold min-w-[48px] text-right" style={{ color: nosEnergy > 20 ? "#06B6D4" : "#EF4444" }}>
                    {Math.round(nosEnergy)}%
                  </span>
                  <div className="w-20 h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{
                        width: `${nosEnergy}%`,
                        background: nosEnergy > 20
                          ? "linear-gradient(90deg, #06B6D4, #38BDF8)"
                          : "linear-gradient(90deg, #EF4444, #F87171)",
                        boxShadow: isNosActive ? "0 0 8px #06B6D4" : "none",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Scrollable world */}
        <div
          className="relative"
          style={{
            width: svgWidth,
            height: SVG_HEIGHT,
            transform: `translateX(-${cameraX}px)`,
          }}
        >
          <svg width={svgWidth} height={SVG_HEIGHT} className="absolute inset-0">
            {[100, 200, 300, 400].map((y) => (
              <line key={y} x1="0" y1={y} x2={svgWidth} y2={y} stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
            ))}
            <defs>
              <linearGradient id="terrainFillGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22C55E" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#22C55E" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="terrainStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <linearGradient id="wallWarningGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="50%" stopColor="#334155" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
            </defs>
            {fillPath && <path d={fillPath} fill="url(#terrainFillGrad)" />}
            <path d={path} fill="none" stroke="url(#terrainStrokeGrad)" strokeWidth={4} />

            {/* Start line */}
            {terrain.length > 0 && (
              <>
                <line x1={terrain[0].x} y1="0" x2={terrain[0].x} y2={SVG_HEIGHT} stroke="rgba(255,255,255,0.3)" strokeWidth="2" strokeDasharray="8 6" />
                <text x={terrain[0].x + 10} y="28" fill="rgba(255,255,255,0.5)" fontSize="13" fontWeight="600">START</text>
              </>
            )}
            {/* Finish line */}
            <line x1={finishX} y1="0" x2={finishX} y2={SVG_HEIGHT} stroke="#EF4444" strokeWidth="2" strokeDasharray="8 6" />
            <text x={finishX - 55} y="28" fill="#EF4444" fontSize="13" fontWeight="600">FINISH</text>

            {/* Finish barrier wall */}
            {terrain.length > 0 && (
              <g transform={`translate(${finishX + 100}, 0)`}>
                {/* Wall post/column */}
                <rect
                  x="0"
                  y="0"
                  width="16"
                  height={SVG_HEIGHT}
                  fill="url(#wallWarningGrad)"
                  stroke="rgba(255,255,255,0.15)"
                  strokeWidth="1"
                />
                {/* Neon hazard lines */}
                <line x1="0" y1="0" x2="16" y2="16" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="50" x2="16" y2="66" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="100" x2="16" y2="116" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="150" x2="16" y2="166" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="200" x2="16" y2="216" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="250" x2="16" y2="266" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="300" x2="16" y2="316" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="350" x2="16" y2="366" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="400" x2="16" y2="416" stroke="#EF4444" strokeWidth="2" />
                <line x1="0" y1="450" x2="16" y2="466" stroke="#EF4444" strokeWidth="2" />
                
                {/* Wall base */}
                <rect x="-10" y={SVG_HEIGHT - 30} width="36" height="30" fill="#1E293B" rx="4" />
                
                {/* Visual warning light on top */}
                <circle cx="8" cy="0" r="6" fill="#EF4444" className="animate-ping" style={{ transformOrigin: "8px 0px" }} />
                <circle cx="8" cy="0" r="5" fill="#EF4444" />
              </g>
            )}
          </svg>

          {/* Vehicle */}
          <div
            className="absolute"
            style={{
              left: playerX - VEHICLE_SIZE / 2,
              top: playerY - VEHICLE_SIZE + 4,
              width: VEHICLE_SIZE,
              height: VEHICLE_SIZE,
              transform: `rotate(${displayAngle}deg)`,
              transformOrigin: "center bottom",
              transition: "transform 0.06s linear",
              filter: (isSprinting && nosEnergy > 0 && (isMovingRight || isMovingLeft || Math.abs(velocityX) > 0.5))
                ? "drop-shadow(0 0 15px #06B6D4) drop-shadow(0 0 25px #38BDF8) brightness(1.2)"
                : isAirborne
                ? "drop-shadow(0 0 20px rgba(251,191,36,0.5))"
                : "drop-shadow(0 0 12px rgba(34,197,94,0.4))",
              zIndex: 10,
            }}
          >
            <Image
              src={VEHICLE_IMAGES[vehicle]}
              alt={vehicle}
              width={VEHICLE_SIZE}
              height={VEHICLE_SIZE}
              className="w-full h-full object-contain"
              priority
            />
          </div>
        </div>

        {/* Finish overlay — always shown when finished, overrides crash */}
        {hasFinished && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-20 animate-fade-in">
            <div className="text-center">
              <div className="text-4xl sm:text-5xl font-extrabold gradient-text mb-2">🏁 FINISH!</div>
              <p className="text-base sm:text-lg" style={{ color: "var(--color-text-muted)" }}>Track complete</p>
            </div>
          </div>
        )}

        {/* Crash / Failure overlay */}
        {isCrashed && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-20 animate-fade-in">
            <div className="text-center p-6 rounded-2xl border bg-slate-950/90 max-w-sm" style={{ borderColor: "rgba(239,68,68,0.3)", boxShadow: "0 0 30px rgba(239,68,68,0.2)" }}>
              <div className="text-5xl mb-3 animate-bounce">💥</div>
              <div className="text-3xl font-extrabold text-red-500 mb-2">CRASHED!</div>
              <p className="text-xs mb-5 text-slate-400 leading-relaxed">
                You landed at a bad angle, hit the barrier wall too fast, or fell out of bounds. Keep your vehicle aligned with the terrain!
              </p>
              <button
                onClick={handleReset}
                className="w-full py-3 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-500 text-white transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-900/35 cursor-pointer"
                id="crash-retry"
              >
                <FaRedo size={12} />
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Flip combo overlay */}
        {flipCombo && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 z-15 pointer-events-none animate-bounce">
            <div className="px-4 py-2.5 rounded-xl border bg-cyan-950/90 border-cyan-500/50 shadow-lg shadow-cyan-500/25">
              <span className="text-sm font-black tracking-wider text-cyan-300">
                {flipCombo}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ── Mobile Touch Controls ── */}
      {(() => {
        const isNosActive = isSprinting && nosEnergy > 0 && (isMovingRight || isMovingLeft || Math.abs(velocityX) > 0.5);
        const handleTouchStartBoost = () => {
          setIsSprinting(true);
        };
        const handleTouchEndBoost = () => {
          setIsSprinting(false);
        };
        return (
          <div className="flex lg:hidden items-center justify-between mt-4 px-2 gap-3">
            <button
              onTouchStart={(e) => { e.preventDefault(); if (!hasFinished) handleTouchStart("left"); }}
              onTouchEnd={(e) => { e.preventDefault(); handleTouchEnd("left"); }}
              onMouseDown={() => { if (!hasFinished) handleTouchStart("left"); }}
              onMouseUp={() => handleTouchEnd("left")}
              onMouseLeave={() => handleTouchEnd("left")}
              className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl select-none active:scale-95 transition-transform touch-none"
              style={{
                background: isMovingLeft ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${isMovingLeft ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)"}`,
                color: isMovingLeft ? "white" : "var(--color-text-muted)",
              }}
              id="touch-left"
            >
              <FaChevronLeft size={16} />
              <span className="text-xs font-semibold">LEFT</span>
            </button>

            <button
              onTouchStart={(e) => { e.preventDefault(); if (!hasFinished) handleTouchStartBoost(); }}
              onTouchEnd={(e) => { e.preventDefault(); handleTouchEndBoost(); }}
              onMouseDown={() => { if (!hasFinished) handleTouchStartBoost(); }}
              onMouseUp={() => handleTouchEndBoost()}
              onMouseLeave={() => handleTouchEndBoost()}
              className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl select-none active:scale-95 transition-transform touch-none"
              style={{
                background: isNosActive ? "rgba(6,182,212,0.3)" : "rgba(6,182,212,0.08)",
                border: `1px solid ${isNosActive ? "rgba(6,182,212,0.6)" : "rgba(6,182,212,0.25)"}`,
                color: isNosActive ? "#22D3EE" : "#06B6D4",
              }}
              id="touch-boost"
            >
              <span className="text-xs font-bold">🚀 BOOST</span>
            </button>

            <button
              onTouchStart={(e) => { e.preventDefault(); if (!hasFinished) handleTouchStart("right"); }}
              onTouchEnd={(e) => { e.preventDefault(); handleTouchEnd("right"); }}
              onMouseDown={() => { if (!hasFinished) handleTouchStart("right"); }}
              onMouseUp={() => handleTouchEnd("right")}
              onMouseLeave={() => handleTouchEnd("right")}
              className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl select-none active:scale-95 transition-transform touch-none"
              style={{
                background: isMovingRight ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${isMovingRight ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)"}`,
                color: isMovingRight ? "white" : "var(--color-text-muted)",
              }}
              id="touch-right"
            >
              <span className="text-xs font-semibold">RIGHT</span>
              <FaChevronRight size={16} />
            </button>
          </div>
        );
      })()}
    </div>
  );
}
