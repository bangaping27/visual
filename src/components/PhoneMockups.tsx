"use client";

import React from "react";
import { THEMES } from "@/lib/themes";

interface MockupCardProps {
  themeId: "klasik" | "kilas-balik" | "mekar";
  title: string;
  dates: string;
  city: string;
  distance: string;
  rotationClass: string;
  zIndexClass: string;
  translateClass: string;
}

function PhoneMockup({
  themeId,
  title,
  dates,
  city,
  distance,
  rotationClass,
  zIndexClass,
  translateClass,
}: MockupCardProps) {
  const theme = THEMES[themeId];

  return (
    <div
      className={`relative w-[178px] sm:w-[196px] aspect-[9/16] rounded-[24px] border border-zinc-800 p-1.5 bg-zinc-950 shadow-2xl transition-transform duration-300 hover:z-30 hover:scale-[1.03] ${rotationClass} ${zIndexClass} ${translateClass}`}
    >
      <div
        className="relative h-full w-full overflow-hidden rounded-[18px] flex flex-col justify-between p-3.5"
        style={{ backgroundColor: theme.mapBgFallback }}
      >
        {/* Subtle map grid SVG background */}
        <svg
          className="absolute inset-0 h-full w-full opacity-25 pointer-events-none"
          viewBox="0 0 180 320"
          fill="none"
        >
          <path
            d="M0 45 H180 M0 110 H180 M0 185 H180 M0 250 H180 M40 0 V320 M95 0 V320 M145 0 V320"
            stroke={theme.isDark ? "#52525b" : "#a1a1aa"}
            strokeWidth="0.75"
          />
          <path
            d="M-10 80 Q 60 65, 110 120 T 195 160"
            stroke={theme.isDark ? "#3f3f46" : "#d4d4d8"}
            strokeWidth="2"
          />
          <path
            d="M25 320 Q 75 210, 120 150 T 165 0"
            stroke={theme.isDark ? "#3f3f46" : "#d4d4d8"}
            strokeWidth="1.5"
          />
        </svg>

        {/* Tint layer */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundColor: theme.mapTintColor }}
        />

        {/* Route SVG */}
        <svg
          className="absolute inset-0 h-full w-full pointer-events-none"
          viewBox="0 0 180 320"
          fill="none"
        >
          <path
            d="M36 248 C 46 210, 82 204, 88 168 C 94 134, 62 122, 92 98 C 118 78, 134 96, 138 72"
            stroke={theme.routeGlowColor}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M36 248 C 46 210, 82 204, 88 168 C 94 134, 62 122, 92 98 C 118 78, 134 96, 138 72"
            stroke={theme.routeColor}
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeDasharray={theme.routeDashed ? "6 5" : undefined}
          />
          {/* Moving tip avatar */}
          <circle
            cx="138"
            cy="72"
            r="9"
            fill={theme.avatarRingColor}
            opacity="0.28"
          />
          <circle
            cx="138"
            cy="72"
            r="5.5"
            fill={theme.avatarBgColor}
            stroke={theme.avatarRingColor}
            strokeWidth="2"
          />
        </svg>

        {/* Header */}
        <div className="relative z-10">
          <p
            className="font-serif text-[17px] leading-tight"
            style={{ color: theme.textPrimary }}
          >
            {title}
          </p>
          <p
            className="font-mono text-[9px] mt-0.5 opacity-80"
            style={{ color: theme.textSecondary }}
          >
            {dates}
          </p>

          {/* Polaroid City Sticker */}
          <div className="mt-4 flex justify-center">
            <div
              className="relative -rotate-2 px-2.5 py-1 rounded border text-[9px] font-mono font-semibold tracking-wide shadow-md"
              style={{
                backgroundColor: theme.stickerBg,
                color: theme.stickerText,
                borderColor: theme.stickerBorder,
              }}
            >
              <span
                className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-[1px]"
                style={{ backgroundColor: theme.stickerTape }}
              />
              {city}
            </div>
          </div>
        </div>

        {/* Bottom HUD */}
        <div
          className="relative z-10 rounded-xl border p-2.5"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="font-mono text-[10px] font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {distance}
            </span>
            <span
              className="text-[10px]"
              style={{ color: theme.progressFill }}
            >
              {theme.iconSymbol}
            </span>
          </div>
          <div
            className="mt-1.5 h-1 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: theme.progressTrack }}
          >
            <div
              className="h-full w-3/4 rounded-full"
              style={{ backgroundColor: theme.progressFill }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PhoneMockups() {
  return (
    <div className="relative flex items-center justify-center py-8 lg:py-4 select-none">
      <div className="flex items-center justify-center -space-x-8 sm:-space-x-6">
        <PhoneMockup
          themeId="klasik"
          title="Klasik"
          dates="02–16 MAR 2026"
          city="Yogyakarta"
          distance="1,184 km"
          rotationClass="-rotate-6"
          zIndexClass="z-10"
          translateClass="translate-y-4"
        />
        <PhoneMockup
          themeId="kilas-balik"
          title="Kilas Balik"
          dates="REKAP 2026"
          city="Bandung"
          distance="4,820 km"
          rotationClass="rotate-0"
          zIndexClass="z-20"
          translateClass="-translate-y-3"
        />
        <PhoneMockup
          themeId="mekar"
          title="Mekar"
          dates="SPRING TRIP"
          city="Ubud, Bali"
          distance="942 km"
          rotationClass="rotate-6"
          zIndexClass="z-10"
          translateClass="translate-y-5"
        />
      </div>
    </div>
  );
}
