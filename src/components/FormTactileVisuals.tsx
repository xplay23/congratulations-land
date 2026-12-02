"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { ChildGender } from "@/lib/types";
import type { PublicPraisePreset } from "@/lib/video/form-config";

/**
 * Shared warm tactile form visuals and primitives aligned with DESIGN.md.
 * Reusable across /create/video, /create/storybook, and /create/photo-animation.
 */

/**
 * Crisp gender symbol icon (♂ / ♀) in a soft pastel medallion — clean,
 * readable, zero cartoon clutter.
 */
export function GenderIconBadge({
  gender,
  active,
  className = "h-9 w-9",
}: {
  gender: ChildGender;
  active?: boolean;
  className?: string;
}) {
  if (gender === "girl") {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex ${className} shrink-0 items-center justify-center rounded-full transition ${
          active
            ? "bg-[var(--color-accent)] text-[var(--color-surface)] shadow-xs"
            : "bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
        }`}
      >
        <svg viewBox="0 0 20 20" fill="none" className="h-4.5 w-4.5">
          <circle cx="10" cy="7.5" r="4.4" stroke="currentColor" strokeWidth="2.1" />
          <path
            d="M10 12V17.5M7.2 15H12.8"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${className} shrink-0 items-center justify-center rounded-full transition ${
        active
          ? "bg-[var(--color-sky-ink)] text-[var(--color-surface)] shadow-xs"
          : "bg-[var(--color-sky-bg)] text-[var(--color-sky-ink)]"
      }`}
    >
      <svg viewBox="0 0 20 20" fill="none" className="h-4.5 w-4.5">
        <circle cx="8.3" cy="11.7" r="4.4" stroke="currentColor" strokeWidth="2.1" />
        <path
          d="M11.6 8.4L16.5 3.5M12.4 3.5H16.5V7.6"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/**
 * Handcrafted multi-tone tactile SVG spot icons for Praise / Achievement tiles.
 */
export function TactilePraiseVisual({
  icon,
  className = "h-11 w-11",
}: {
  icon: PublicPraisePreset["icon"] | "custom";
  className?: string;
}) {
  switch (icon) {
    case "bike":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#EAF3FA" />
          <circle cx="15.5" cy="30.5" r="5.5" fill="#FFFDF9" stroke="#246794" strokeWidth="2.2" />
          <circle cx="32.5" cy="30.5" r="5.5" fill="#FFFDF9" stroke="#246794" strokeWidth="2.2" />
          <path
            d="M15.5 30.5L22.5 21.5H30L32.5 30.5M22.5 21.5L25 30.5H15.5M29 17.5H33M19.5 18.5H23.5"
            stroke="#DC593D"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="30.5" r="1.4" fill="#F2B94B" />
          <circle cx="32.5" cy="30.5" r="1.4" fill="#F2B94B" />
        </svg>
      );
    case "book":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
          <path
            d="M11 17.5C11 15.8 12.4 14.5 14 14.5H22C23.1 14.5 24 15.4 24 16.5V34.5C24 33.4 23.1 32.5 22 32.5H14C12.4 32.5 11 31.2 11 29.5V17.5Z"
            fill="#FFFDF9"
            stroke="#9E5A14"
            strokeWidth="1.9"
          />
          <path
            d="M37 17.5C37 15.8 35.6 14.5 34 14.5H26C24.9 14.5 24 15.4 24 16.5V34.5C24 33.4 24.9 32.5 26 32.5H34C35.6 32.5 37 31.2 37 29.5V17.5Z"
            fill="#FAF6EE"
            stroke="#9E5A14"
            strokeWidth="1.9"
          />
          <path d="M15 20.5H20.5M15 25H19.5" stroke="#DC593D" strokeWidth="2" strokeLinecap="round" />
          <circle cx="30.5" cy="22.5" r="3" fill="#F2B94B" />
          <path d="M27.5 28.5H33.5" stroke="#236B4B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "home":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#E8F4EC" />
          <path
            d="M14 23.5V34.5C14 35.6 14.9 36.5 16 36.5H32C33.1 36.5 34 35.6 34 34.5V23.5"
            fill="#FFFDF9"
            stroke="#236B4B"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M11 24.5L24 13.5L37 24.5"
            stroke="#DC593D"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="21" y="27.5" width="6" height="9" rx="2.5" fill="#F2B94B" />
          <circle cx="24" cy="22.5" r="2.3" fill="#236B4B" />
        </svg>
      );
    case "palette":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FDEBE6" />
          <path
            d="M24 12C17.2 12 12 17 12 23.3C12 29.6 17 34.8 23.3 34.8H25.2C27.1 34.8 28.3 33.4 28.3 31.8C28.3 30.9 27.9 30.1 27.5 29.5C27 28.8 27.4 27.8 28.2 27.8H30.2C33.6 27.8 36.2 25.1 36.2 21.7C36.2 16.3 30.7 12 24 12Z"
            fill="#FFFDF9"
            stroke="#9E5A14"
            strokeWidth="2"
          />
          <circle cx="18" cy="21.5" r="2.2" fill="#DC593D" />
          <circle cx="22.8" cy="17.6" r="2.2" fill="#F2B94B" />
          <circle cx="28.8" cy="18.6" r="2.2" fill="#246794" />
          <circle cx="31.2" cy="23.4" r="2.2" fill="#236B4B" />
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FDEBE6" />
          <path
            d="M24 35.5C24 35.5 13 28.7 13 21C13 17.2 16 14.5 19.4 14.5C21.6 14.5 23.2 15.7 24 17.2C24.8 15.7 26.4 14.5 28.6 14.5C32 14.5 35 17.2 35 21C35 28.7 24 35.5 24 35.5Z"
            fill="#DC593D"
          />
          <path
            d="M17.8 20.5C17.8 19.1 18.8 18 20.2 18"
            stroke="#FFFDF9"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="36" cy="13.5" r="2.6" fill="#F2B94B" />
        </svg>
      );
    case "custom":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#F2EBDD" />
          <rect x="13" y="13" width="20" height="24" rx="5" fill="#FFFDF9" stroke="#9E5A14" strokeWidth="1.9" />
          <path d="M17.5 20H25.5M17.5 25.5H23" stroke="#C4B6A8" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M26.5 30.5L35 22L38 25L29.5 33.5L25.5 34.5L26.5 30.5Z"
            fill="#DC593D"
            stroke="#FFFDF9"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "sparkles":
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
          <path
            d="M23 11.5L25.8 19.2L33.5 22L25.8 24.8L23 32.5L20.2 24.8L12.5 22L20.2 19.2L23 11.5Z"
            fill="#F2B94B"
            stroke="#9E5A14"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="34.5" cy="14" r="2.6" fill="#DC593D" />
          <circle cx="33.5" cy="33" r="2.2" fill="#246794" />
        </svg>
      );
  }
}

/**
 * Handcrafted multi-tone tactile SVG spot icons for Photo Animation motion presets.
 */
export function TactileMotionVisual({
  kind,
  className = "h-11 w-11",
}: {
  kind: "auto" | "smile" | "hug" | "custom";
  className?: string;
}) {
  switch (kind) {
    case "auto":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#E8F4EC" />
          <path
            d="M23 12L25.7 19.3L33 22L25.7 24.7L23 32L20.3 24.7L13 22L20.3 19.3L23 12Z"
            fill="#236B4B"
          />
          <circle cx="34.5" cy="14" r="3" fill="#F2B94B" />
          <circle cx="33.5" cy="33" r="2.3" fill="#DC593D" />
        </svg>
      );
    case "smile":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
          <circle cx="24" cy="24" r="11.5" fill="#FFFDF9" stroke="#9E5A14" strokeWidth="2" />
          <circle cx="19.8" cy="21.5" r="1.7" fill="#241D18" />
          <circle cx="28.2" cy="21.5" r="1.7" fill="#241D18" />
          <circle cx="17" cy="25.5" r="2" fill="#F29B88" fillOpacity="0.6" />
          <circle cx="31" cy="25.5" r="2" fill="#F29B88" fillOpacity="0.6" />
          <path
            d="M19.5 27C21.2 29.8 26.8 29.8 28.5 27"
            stroke="#DC593D"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "hug":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FDEBE6" />
          <path
            d="M24 35C24 35 13 28.5 13 20.8C13 17.2 15.8 14.5 19.2 14.5C21.4 14.5 23.1 15.7 24 17.2C24.9 15.7 26.6 14.5 28.8 14.5C32.2 14.5 35 17.2 35 20.8C35 28.5 24 35 24 35Z"
            fill="#DC593D"
          />
          <circle cx="35.5" cy="14" r="2.6" fill="#F2B94B" />
          <path
            d="M17.8 20.4C17.8 19 18.8 18 20.2 18"
            stroke="#FFFDF9"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "custom":
    default:
      return <TactilePraiseVisual icon="custom" className={className} />;
  }
}

/**
 * Live interactive storybook hero portrait for the "Build without photo" tab.
 * Reactively updates hairstyle/outfit (gender), hair color, eye color, and glasses.
 */
export function StorybookHeroPreview({
  gender,
  hairHex,
  eyeHex,
  hasGlasses,
  childName,
}: {
  gender: ChildGender | null;
  hairHex?: string;
  eyeHex?: string;
  hasGlasses: boolean;
  childName?: string;
}) {
  const isGirl = gender === "girl";
  const resolvedHair = hairHex || "#7B4E2D";
  const resolvedEye = eyeHex || "#4B3526";

  return (
    <div className="flex flex-col items-center gap-2.5">
      <svg
        viewBox="0 0 140 140"
        fill="none"
        className="h-36 w-36 shrink-0 drop-shadow-[0_8px_18px_rgba(158,90,20,0.12)] sm:h-40 sm:w-40"
        aria-hidden="true"
      >
        {/* Warm butter storybook medallion */}
        <rect
          x="6"
          y="6"
          width="128"
          height="128"
          rx="36"
          fill="#FBF1D8"
          stroke="#EEDCA9"
          strokeWidth="2"
        />
        {/* Soft sunlit glow behind head */}
        <circle cx="70" cy="68" r="44" fill="#FFFDF9" fillOpacity="0.65" />

        {/* Back hair (girl twin pigtails / boy nape) */}
        {isGirl ? (
          <>
            {/* Left & right fluffy pigtails */}
            <circle
              cx="30"
              cy="67"
              r="14.5"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
            <circle
              cx="110"
              cy="67"
              r="14.5"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
            <circle
              cx="27"
              cy="77"
              r="10"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
            <circle
              cx="113"
              cy="77"
              r="10"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
            {/* Coral hair ribbons */}
            <ellipse cx="38" cy="56" rx="5.5" ry="4" transform="rotate(-24 38 56)" fill="#DC593D" />
            <ellipse cx="102" cy="56" rx="5.5" ry="4" transform="rotate(24 102 56)" fill="#DC593D" />
            {/* Full back hair silhouette */}
            <path
              d="M37 68C37 36 51 25 70 25C89 25 103 36 103 68V83H37V68Z"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
          </>
        ) : (
          <path
            d="M38 64C38 38 52 28 70 28C88 28 102 38 102 64V73H38V64Z"
            fill={resolvedHair}
            className="transition-colors duration-200"
          />
        )}

        {/* Shoulders & Cozy Outfit */}
        {isGirl ? (
          <>
            <path
              d="M34 128C37 104 51 95 70 95C89 95 103 104 106 128H34Z"
              fill="#DC593D"
            />
            {/* Cream scalloped collar */}
            <path
              d="M54 96.5C58 104 64 105.5 70 101.5C76 105.5 82 104 86 96.5"
              fill="#FFFDF9"
            />
          </>
        ) : (
          <>
            <path
              d="M34 128C37 104 51 95 70 95C89 95 103 104 106 128H34Z"
              fill="#246794"
            />
            <path
              d="M46 112H94"
              stroke="#F2B94B"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M56 96.5C61 102 79 102 84 96.5"
              stroke="#FFFDF9"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Neck */}
        <rect x="62" y="89" width="16" height="11" rx="5.5" fill="#F5D3B3" />

        {/* Ears */}
        <circle cx="40" cy="70" r="5.8" fill="#F6D5B7" />
        <circle cx="100" cy="70" r="5.8" fill="#F6D5B7" />

        {/* Face */}
        <circle cx="70" cy="70" r="28" fill="#FCE2C9" />

        {/* Seamless Front Hair & Bangs (fully covers crown — no scalp gap) */}
        {isGirl ? (
          <>
            <path
              d="M39.5 67C39 38 52.5 26 70 26C87.5 26 101 38 100.5 67C97 58.5 92.5 53 85 50.5C82 54.5 75.5 56.5 67.5 56C59.5 55.5 52.5 52.5 49 49.5C44.5 53.5 41.5 59.5 39.5 67Z"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
            {/* Soft sweeping side bang */}
            <path
              d="M47 45C56 38 72 38 86 47.5C78 53 62 55 46 53.5C45 50 45.5 47 47 45Z"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
            {/* Gentle hair sheen */}
            <path
              d="M54 34C61 30.5 72 30 81 33.5"
              stroke="#FFFDF9"
              strokeOpacity="0.22"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M40.5 64.5C41 40 53.5 29 71.5 29.5C88.5 30 99.5 41.5 99 63.5C91.5 53.5 81 49.5 71 51.5C61 53.5 49.5 51.5 40.5 64.5Z"
              fill={resolvedHair}
              className="transition-colors duration-200"
            />
            <path
              d="M59 32.5C65.5 26 77.5 26.5 83.5 33.5"
              stroke={resolvedHair}
              strokeWidth="6"
              strokeLinecap="round"
              className="transition-colors duration-200"
            />
            <path
              d="M55 36.5C62 33 72 32.5 80 35.5"
              stroke="#FFFDF9"
              strokeOpacity="0.2"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Warm rosy cheeks */}
        <circle cx="49.5" cy="78.5" r="4.8" fill="#F29B88" fillOpacity="0.45" />
        <circle cx="90.5" cy="78.5" r="4.8" fill="#F29B88" fillOpacity="0.45" />

        {/* Large Expressive Eyes with vivid reactive iris & compact pupil */}
        <g>
          {/* Left eye */}
          <ellipse cx="57.5" cy="70" rx="7.1" ry="7.4" fill="#FFFDF9" />
          <circle
            cx="57.8"
            cy="70.2"
            r="5.5"
            fill={resolvedEye}
            stroke="#241D18"
            strokeOpacity="0.18"
            strokeWidth="0.9"
            className="transition-colors duration-200"
          />
          {/* Subtle lower iris catchlight so color pops clearly */}
          <ellipse cx="57.8" cy="73.2" rx="3" ry="1.3" fill="#FFFDF9" fillOpacity="0.26" />
          <circle cx="57.8" cy="70" r="2.05" fill="#241D18" />
          <circle cx="59.8" cy="67.8" r="1.45" fill="#FFFDF9" />
          <circle cx="55.7" cy="72" r="0.7" fill="#FFFDF9" fillOpacity="0.85" />
          {/* Gentle upper eyelid */}
          <path
            d={isGirl ? "M49.5 67.5C52.2 62.5 62.2 62.5 64.5 67" : "M50.5 67C53 62.8 62 62.8 64.5 67"}
            stroke="#593B2B"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Right eye */}
          <ellipse cx="82.5" cy="70" rx="7.1" ry="7.4" fill="#FFFDF9" />
          <circle
            cx="82.2"
            cy="70.2"
            r="5.5"
            fill={resolvedEye}
            stroke="#241D18"
            strokeOpacity="0.18"
            strokeWidth="0.9"
            className="transition-colors duration-200"
          />
          <ellipse cx="82.2" cy="73.2" rx="3" ry="1.3" fill="#FFFDF9" fillOpacity="0.26" />
          <circle cx="82.2" cy="70" r="2.05" fill="#241D18" />
          <circle cx="84.2" cy="67.8" r="1.45" fill="#FFFDF9" />
          <circle cx="80.1" cy="72" r="0.7" fill="#FFFDF9" fillOpacity="0.85" />
          <path
            d={isGirl ? "M75.5 67C77.8 62.5 87.8 62.5 90.5 67.5" : "M75.5 67C78 62.8 87 62.8 89.5 67"}
            stroke="#593B2B"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>

        {/* Friendly smile */}
        <path
          d="M62.5 83.2C66 87.5 74 87.5 77.5 83.2"
          stroke="#9E4A2B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Reactive Rounded Storybook Glasses */}
        {hasGlasses && (
          <g>
            <circle
              cx="57.5"
              cy="70"
              r="10.4"
              fill="#FFFDF9"
              fillOpacity="0.18"
              stroke="#6B4423"
              strokeWidth="2.3"
            />
            <circle
              cx="82.5"
              cy="70"
              r="10.4"
              fill="#FFFDF9"
              fillOpacity="0.18"
              stroke="#6B4423"
              strokeWidth="2.3"
            />
            <path
              d="M67.9 69.8C69.2 68.7 70.8 68.7 72.1 69.8"
              stroke="#6B4423"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M41.5 67.8L47.2 69.2M98.5 67.8L92.8 69.2"
              stroke="#6B4423"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Golden storybook stars */}
        <path
          d="M114 22L116.3 27.6L122 29.8L116.3 32L114 37.6L111.7 32L106 29.8L111.7 27.6L114 22Z"
          fill="#F2B94B"
        />
        <circle cx="24" cy="30" r="3.4" fill="#DC593D" fillOpacity="0.7" />
      </svg>

      {childName?.trim() && (
        <span className="rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] px-3.5 py-0.5 font-display text-sm font-extrabold text-[var(--color-ink)] shadow-2xs">
          {childName.trim()}
        </span>
      )}
    </div>
  );
}

/**
 * Handcrafted multi-tone tactile SVG spot icons for Storybook tones, worlds,
 * plots, and section headers — matching TactilePraiseVisual's warm craft aesthetic.
 * Returns null for unrecognized CMS custom icon names so caller can fall back to Lucide.
 */
export function TactileStorybookVisual({
  icon,
  slug,
  className = "h-11 w-11",
}: {
  icon?: string;
  slug?: string;
  className?: string;
}) {
  const key = (slug || "").toLowerCase();
  const ic = (icon || "").toLowerCase();

  // Specific plot slugs that share an icon name with tone/world
  if (key === "mystery_treasure") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
        {/* Treasure chest */}
        <rect x="12" y="21" width="24" height="14" rx="4" fill="#B86B2B" stroke="#7A4112" strokeWidth="1.9" />
        <path
          d="M12 22C12 16.5 16.5 14 24 14C31.5 14 36 16.5 36 22H12Z"
          fill="#DC593D"
          stroke="#7A4112"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M12 23.5H36" stroke="#F2B94B" strokeWidth="3" />
        <rect x="21" y="21" width="6" height="6.5" rx="2" fill="#F2B94B" stroke="#7A4112" strokeWidth="1.6" />
        <circle cx="24" cy="24.2" r="1.1" fill="#7A4112" />
        <circle cx="35.5" cy="13.5" r="2.2" fill="#F2B94B" />
      </svg>
    );
  }

  if (key === "magic_discovery" || key === "discovery") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#F2EAF9" />
        {/* Glowing discovery bulb / starlight */}
        <path
          d="M24 12.5C18.8 12.5 15 16.3 15 21.1C15 24.3 16.8 26.8 19 28.4V31C19 32 19.8 32.8 20.8 32.8H27.2C28.2 32.8 29 32 29 31V28.4C31.2 26.8 33 24.3 33 21.1C33 16.3 29.2 12.5 24 12.5Z"
          fill="#F9D56E"
          stroke="#7B4BA8"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M20.5 35.8H27.5" stroke="#7B4BA8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M24 17.5L25.4 20.6L28.5 22L25.4 23.4L24 26.5L22.6 23.4L19.5 22L22.6 20.6L24 17.5Z" fill="#FFFDF9" />
        <circle cx="35.5" cy="14" r="2.2" fill="#DC593D" />
      </svg>
    );
  }

  // Match by icon name (normalized or legacy)
  if (ic === "moon") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#ECE8FA" />
        <path
          d="M28.8 30.8C22.9 30.8 18.2 26.1 18.2 20.2C18.2 17.3 19.3 14.7 21.2 12.8C16.2 13.7 12.5 18.1 12.5 23.3C12.5 29.2 17.3 34 23.2 34C27.5 34 31.2 31.4 32.8 27.7C31.6 29.6 30.3 30.8 28.8 30.8Z"
          fill="#F2B94B"
          stroke="#5B489A"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M32 13L33.2 16L36.2 17.2L33.2 18.4L32 21.4L30.8 18.4L27.8 17.2L30.8 16L32 13Z"
          fill="#DC593D"
        />
        <circle cx="26" cy="22.5" r="1.6" fill="#5B489A" />
      </svg>
    );
  }

  if (ic === "sparkles") {
    return <TactilePraiseVisual icon="sparkles" className={className} />;
  }

  if (ic === "compass") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#EAF3FA" />
        <circle cx="24" cy="24" r="11.5" fill="#FFFDF9" stroke="#246794" strokeWidth="2.1" />
        <path d="M28.5 19.5L25.8 25.8L19.5 28.5L22.2 22.2L28.5 19.5Z" fill="#DC593D" />
        <path d="M19.5 28.5L22.2 22.2L25.8 25.8L19.5 28.5Z" fill="#246794" />
        <circle cx="24" cy="24" r="1.8" fill="#F2B94B" />
      </svg>
    );
  }

  if (ic === "smile") {
    return <TactileMotionVisual kind="smile" className={className} />;
  }

  if (ic === "wand2" || ic === "wand") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#F3EAFA" />
        <path
          d="M14 34L27.5 20.5"
          stroke="#7A48A6"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M14 34L27.5 20.5"
          stroke="#FFFDF9"
          strokeWidth="1.2"
          strokeDasharray="2 4"
          strokeLinecap="round"
        />
        <path
          d="M29.5 12L31.4 16.8L36.5 17.2L32.6 20.5L33.8 25.5L29.5 22.8L25.2 25.5L26.4 20.5L22.5 17.2L27.6 16.8L29.5 12Z"
          fill="#F2B94B"
          stroke="#9E5A14"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="17.5" r="2.2" fill="#DC593D" />
        <circle cx="35.5" cy="31.5" r="1.8" fill="#246794" />
      </svg>
    );
  }

  if (ic === "rocket") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E8F1FB" />
        {/* Flame */}
        <path d="M16 32C14.5 34.5 15 36.5 15 36.5C15 36.5 17.5 36.5 19.5 34.5L16 32Z" fill="#F2B94B" />
        {/* Fins */}
        <path d="M17.5 25L13 28.5L17 31.5" fill="#DC593D" />
        <path d="M23 30.5L19.5 35L16.5 31" fill="#DC593D" />
        {/* Rocket body */}
        <path
          d="M34.5 13.5C29.5 13.5 24 16.5 20 21.5L16.5 28L20 31.5L26.5 28C31.5 24 34.5 18.5 34.5 13.5Z"
          fill="#FFFDF9"
          stroke="#246794"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M29.2 14.5L33.5 18.8" stroke="#DC593D" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="26.2" cy="21.8" r="2.8" fill="#63B3ED" stroke="#246794" strokeWidth="1.6" />
        <circle cx="15" cy="15.5" r="2" fill="#F2B94B" />
      </svg>
    );
  }

  if (ic === "waves") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E3F5F3" />
        {/* Cheerful coral fish */}
        <ellipse cx="25" cy="21.5" rx="7.5" ry="5" fill="#EE7A4F" stroke="#9E4A2B" strokeWidth="1.7" />
        <path d="M17.5 21.5L13 17.8V25.2L17.5 21.5Z" fill="#F2B94B" stroke="#9E4A2B" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="28.3" cy="20.6" r="1.2" fill="#241D18" />
        {/* Bubbles */}
        <circle cx="34.5" cy="15" r="2" fill="#FFFDF9" stroke="#1E7B85" strokeWidth="1.4" />
        <circle cx="32.5" cy="11.8" r="1.2" fill="#FFFDF9" />
        {/* Turquoise waves */}
        <path
          d="M11 31.5C13.5 29.5 16 29.5 18.5 31.5C21 33.5 23.5 33.5 26 31.5C28.5 29.5 31 29.5 33.5 31.5C35 32.6 36.2 33 37.5 32.5"
          stroke="#1E7B85"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M13 35.8C15.5 34.2 18 34.2 20.5 35.8C23 37.4 25.5 37.4 28 35.8C30.5 34.2 33 34.2 35.5 35.8"
          stroke="#5EB6BE"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (ic === "footprints" || ic === "paw") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E8F4EC" />
        {/* Dino footprint + warm fern accent */}
        <ellipse cx="23.5" cy="28.5" rx="7.5" ry="6.2" fill="#3D8B5E" />
        <ellipse cx="15.5" cy="19.5" rx="2.7" ry="4.4" transform="rotate(-18 15.5 19.5)" fill="#5AA87A" />
        <ellipse cx="23.5" cy="16.5" rx="2.9" ry="4.8" fill="#5AA87A" />
        <ellipse cx="31.5" cy="19.5" rx="2.7" ry="4.4" transform="rotate(18 31.5 19.5)" fill="#5AA87A" />
        <circle cx="23.5" cy="28.5" r="2.6" fill="#F2B94B" fillOpacity="0.85" />
      </svg>
    );
  }

  if (ic === "cpu") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#EBF2F8" />
        {/* Friendly cute robot head */}
        <path d="M24 12V16" stroke="#246794" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="24" cy="11.5" r="2.4" fill="#DC593D" />
        <rect x="13" y="16" width="22" height="18" rx="6" fill="#FFFDF9" stroke="#246794" strokeWidth="2.1" />
        <rect x="10" y="22.5" width="3" height="5.5" rx="1.5" fill="#F2B94B" />
        <rect x="35" y="22.5" width="3" height="5.5" rx="1.5" fill="#F2B94B" />
        <circle cx="19.5" cy="23.5" r="2.3" fill="#236B4B" />
        <circle cx="28.5" cy="23.5" r="2.3" fill="#236B4B" />
        <path d="M19.5 29H28.5" stroke="#DC593D" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }

  if (ic === "home") {
    return <TactilePraiseVisual icon="home" className={className} />;
  }

  if (ic === "snowflake") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E6F4FC" />
        <path
          d="M24 12V36M13.6 18L34.4 30M34.4 18L13.6 30"
          stroke="#2E86C1"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M21.2 14.5L24 17.2L26.8 14.5M21.2 33.5L24 30.8L26.8 33.5M14.5 21.8L17.8 20.5L16.5 17.2M33.5 26.2L30.2 27.5L31.5 30.8M31.5 17.2L30.2 20.5L33.5 21.8M16.5 30.8L17.8 27.5L14.5 26.2"
          stroke="#5DADE2"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="3.4" fill="#FFFDF9" stroke="#F2B94B" strokeWidth="2" />
      </svg>
    );
  }

  if (ic === "heart") {
    return <TactilePraiseVisual icon="heart" className={className} />;
  }

  if (ic === "shield") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E8F4EC" />
        <path
          d="M24 12.5L34.5 16.5V23.8C34.5 29.8 29.9 34.3 24 36.2C18.1 34.3 13.5 29.8 13.5 23.8V16.5L24 12.5Z"
          fill="#236B4B"
          stroke="#184C35"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M24 18.2L25.6 22L29.6 22.3L26.5 24.9L27.5 28.8L24 26.7L20.5 28.8L21.5 24.9L18.4 22.3L22.4 22L24 18.2Z"
          fill="#F2B94B"
        />
      </svg>
    );
  }

  if (ic === "map") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#EAF3FA" />
        <path
          d="M12.5 17L20 14L28 17L35.5 14V31L28 34L20 31L12.5 34V17Z"
          fill="#FFFDF9"
          stroke="#246794"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M20 14V31M28 17V34" stroke="#C6D9E8" strokeWidth="1.5" />
        <path
          d="M16 28.5C19 25 22 25.5 25 23C27.5 21 29 21 31.5 19"
          stroke="#F2B94B"
          strokeWidth="2.1"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />
        <circle cx="31.5" cy="18.5" r="2.6" fill="#DC593D" />
      </svg>
    );
  }

  if (ic === "custom" || ic === "pencil") {
    return <TactilePraiseVisual icon="custom" className={className} />;
  }

  if (ic === "book" || ic === "bookopen") {
    return <TactilePraiseVisual icon="book" className={className} />;
  }

  if (ic === "palette") {
    return <TactilePraiseVisual icon="palette" className={className} />;
  }

  return null;
}

/**
 * Colorful tactile spot icons for Storybook Step 5 companion type cards.
 */
export function TactileCompanionTypeVisual({
  kind,
  className = "h-11 w-11",
}: {
  kind: "none" | "pet" | "family" | "friend";
  className?: string;
}) {
  switch (kind) {
    case "pet":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
          {/* Warm pet paw with coral toes */}
          <ellipse cx="24" cy="29" rx="7.8" ry="6.2" fill="#C97334" />
          <circle cx="15" cy="21" r="3.4" fill="#DC593D" />
          <circle cx="21" cy="16.5" r="3.5" fill="#DC593D" />
          <circle cx="27.5" cy="16.5" r="3.5" fill="#DC593D" />
          <circle cx="33" cy="21" r="3.4" fill="#DC593D" />
          <ellipse cx="24" cy="29.5" rx="3.4" ry="2.4" fill="#F9D5A7" />
        </svg>
      );
    case "family":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#FDEBE6" />
          {/* Adult + child warm family silhouette + golden heart */}
          <circle cx="19.5" cy="20" r="4.6" fill="#246794" />
          <path d="M12.5 34.5C13.2 28.5 16 26.2 19.5 26.2C23 26.2 25.8 28.5 26.5 34.5H12.5Z" fill="#246794" />
          <circle cx="30.5" cy="22.8" r="3.6" fill="#DC593D" />
          <path d="M25.2 34.5C25.8 29.8 27.9 28 30.5 28C33.1 28 35.2 29.8 35.8 34.5H25.2Z" fill="#DC593D" />
          <path
            d="M27.5 15.8C27.5 15.8 24 13.7 24 11.4C24 10.2 24.9 9.4 26 9.4C26.7 9.4 27.2 9.8 27.5 10.3C27.8 9.8 28.3 9.4 29 9.4C30.1 9.4 31 10.2 31 11.4C31 13.7 27.5 15.8 27.5 15.8Z"
            fill="#F2B94B"
          />
        </svg>
      );
    case "friend":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#EAF3FA" />
          {/* Friendly child buddy with bright scarf & star */}
          <circle cx="22.5" cy="19.5" r="5.5" fill="#FCE2C9" stroke="#246794" strokeWidth="1.8" />
          <path d="M17.5 17.5C18.5 14 26.5 14 27.5 17.5" fill="#9E5A14" />
          <circle cx="20.6" cy="19.5" r="0.9" fill="#241D18" />
          <circle cx="24.4" cy="19.5" r="0.9" fill="#241D18" />
          <path d="M20.6 22C21.5 23 23.5 23 24.4 22" stroke="#9E4A2B" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M14 35C15 29 18.2 26.8 22.5 26.8C26.8 26.8 30 29 31 35H14Z" fill="#236B4B" />
          <path d="M18.5 27.4H26.5" stroke="#F2B94B" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M34 12.5L35.2 15.5L38.2 16.7L35.2 17.9L34 20.9L32.8 17.9L29.8 16.7L32.8 15.5L34 12.5Z"
            fill="#F2B94B"
          />
        </svg>
      );
    case "none":
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="14" fill="#F2EBDD" />
          <circle cx="24" cy="24" r="10.5" fill="#FFFDF9" stroke="#96897E" strokeWidth="2.1" />
          <path d="M16.8 16.8L31.2 31.2" stroke="#96897E" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Colorful tactile mini-illustrations for Pet Species selector chips.
 */
export function TactilePetSpeciesVisual({
  slug,
  className = "h-7 w-7",
}: {
  slug: string;
  className?: string;
}) {
  const key = slug.toLowerCase();
  if (key === "dog") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#FBF1D8" />
        {/* Floppy ears */}
        <ellipse cx="10.5" cy="18.5" rx="3.4" ry="6.2" transform="rotate(14 10.5 18.5)" fill="#8C5327" />
        <ellipse cx="25.5" cy="18.5" rx="3.4" ry="6.2" transform="rotate(-14 25.5 18.5)" fill="#8C5327" />
        {/* Puppy head */}
        <circle cx="18" cy="18.5" r="8.2" fill="#D99B5E" />
        <ellipse cx="18" cy="21.5" rx="4.4" ry="3.4" fill="#FFF4E3" />
        <circle cx="14.8" cy="16.8" r="1.2" fill="#241D18" />
        <circle cx="21.2" cy="16.8" r="1.2" fill="#241D18" />
        <ellipse cx="18" cy="20.2" rx="2" ry="1.4" fill="#3D2618" />
        <path d="M16.2 22.8C17 23.7 19 23.7 19.8 22.8" stroke="#7A4112" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (key === "cat") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#FDEBE6" />
        {/* Pointed ears */}
        <path d="M10.5 16L11.5 9.2L16.5 13.5Z" fill="#E68B55" />
        <path d="M25.5 16L24.5 9.2L19.5 13.5Z" fill="#E68B55" />
        <path d="M11.6 14.5L12.2 11L15 13.5Z" fill="#F7B8B0" />
        <path d="M24.4 14.5L23.8 11L21 13.5Z" fill="#F7B8B0" />
        {/* Kitty head */}
        <ellipse cx="18" cy="19.5" rx="8.4" ry="7.4" fill="#F2A365" />
        <circle cx="14.8" cy="18.5" r="1.2" fill="#241D18" />
        <circle cx="21.2" cy="18.5" r="1.2" fill="#241D18" />
        <path d="M17 20.8H19L18 22Z" fill="#DC593D" />
        <path d="M9.5 19.5H12.5M9.5 21.8H12.5M23.5 19.5H26.5M23.5 21.8H26.5" stroke="#9E4A2B" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (key === "parrot") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#E8F4EC" />
        {/* Colorful parrot */}
        <path d="M14 27C14 17 16.5 11.5 21 11.5C24.5 11.5 26 14.5 26 18C26 23.5 21.5 27 14 27Z" fill="#2D9B63" />
        <path d="M15 24.5C15.5 19.5 18 17.5 21 18.5C21.5 21.5 19 25 15 24.5Z" fill="#246794" />
        <circle cx="20.5" cy="15.2" r="2.1" fill="#FFFDF9" />
        <circle cx="21" cy="15.2" r="1.1" fill="#241D18" />
        {/* Curved beak */}
        <path d="M24.8 14.5C27.5 14.8 28.4 17 26.8 19.2C26 17.6 25.2 17 24.4 17Z" fill="#F2B94B" stroke="#C97334" strokeWidth="1" />
        {/* Red crest */}
        <path d="M17.5 12C17.8 9.8 19.8 9.2 21.2 10.4" stroke="#DC593D" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (key === "rabbit") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#F3EAFA" />
        {/* Long bunny ears */}
        <ellipse cx="14.2" cy="12.2" rx="2.7" ry="6.2" transform="rotate(-8 14.2 12.2)" fill="#FFFDF9" stroke="#C9BDD6" strokeWidth="1.2" />
        <ellipse cx="21.8" cy="12.2" rx="2.7" ry="6.2" transform="rotate(8 21.8 12.2)" fill="#FFFDF9" stroke="#C9BDD6" strokeWidth="1.2" />
        <ellipse cx="14.2" cy="12.5" rx="1.2" ry="3.8" transform="rotate(-8 14.2 12.5)" fill="#F5A9B8" />
        <ellipse cx="21.8" cy="12.5" rx="1.2" ry="3.8" transform="rotate(8 21.8 12.5)" fill="#F5A9B8" />
        {/* Bunny face */}
        <ellipse cx="18" cy="21.8" rx="7.6" ry="6.6" fill="#FFFDF9" stroke="#C9BDD6" strokeWidth="1.2" />
        <circle cx="15.2" cy="20.6" r="1.15" fill="#241D18" />
        <circle cx="20.8" cy="20.6" r="1.15" fill="#241D18" />
        <ellipse cx="18" cy="22.8" rx="1.4" ry="1" fill="#EE7A8A" />
      </svg>
    );
  }
  if (key === "hamster") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#FEF0DC" />
        {/* Round ears */}
        <circle cx="11.5" cy="13.5" r="3" fill="#D9904C" />
        <circle cx="24.5" cy="13.5" r="3" fill="#D9904C" />
        <circle cx="11.5" cy="13.5" r="1.5" fill="#F7B8B0" />
        <circle cx="24.5" cy="13.5" r="1.5" fill="#F7B8B0" />
        {/* Chubby cheeks */}
        <ellipse cx="18" cy="20" rx="8.8" ry="7.4" fill="#E8A96B" />
        <ellipse cx="18" cy="22.2" rx="6.2" ry="4.6" fill="#FFF7EB" />
        <circle cx="13" cy="21.5" r="1.9" fill="#F29B88" fillOpacity="0.6" />
        <circle cx="23" cy="21.5" r="1.9" fill="#F29B88" fillOpacity="0.6" />
        <circle cx="15" cy="18.2" r="1.2" fill="#241D18" />
        <circle cx="21" cy="18.2" r="1.2" fill="#241D18" />
        <ellipse cx="18" cy="20.6" rx="1.4" ry="1" fill="#DC593D" />
      </svg>
    );
  }
  if (key === "turtle") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#E3F5F3" />
        {/* Legs & head */}
        <circle cx="26.8" cy="19.8" r="3.4" fill="#6BB67E" />
        <circle cx="27.8" cy="19.1" r="0.85" fill="#241D18" />
        <rect x="11" y="23.5" width="3.2" height="3.8" rx="1.5" fill="#6BB67E" />
        <rect x="20.5" y="23.5" width="3.2" height="3.8" rx="1.5" fill="#6BB67E" />
        {/* Shell */}
        <path d="M9.5 23.5C9.5 16.5 13 13 17.5 13C22 13 25 16.5 25 23.5H9.5Z" fill="#2E7D56" />
        <path d="M13 18.5H21.5M17.3 13.5V23" stroke="#A7DEC0" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M9 23.5H25.5" stroke="#F2B94B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (key === "custom") {
    return <TactilePraiseVisual icon="custom" className={className} />;
  }
  return <TactileCompanionTypeVisual kind="pet" className={className} />;
}

/**
 * Colorful tactile mini-portraits for Family Relation selector chips.
 */
export function TactileFamilyRelationVisual({
  slug,
  className = "h-7 w-7",
}: {
  slug: string;
  className?: string;
}) {
  const key = slug.toLowerCase();
  if (key === "custom") {
    return <TactilePraiseVisual icon="custom" className={className} />;
  }

  const presets: Record<
    string,
    {
      bg: string;
      shirt: string;
      hair: string;
      style: "woman" | "man" | "grandma" | "grandpa" | "girl" | "boy";
    }
  > = {
    mom: { bg: "#FDEBE6", shirt: "#DC593D", hair: "#7B4B2A", style: "woman" },
    dad: { bg: "#EAF3FA", shirt: "#246794", hair: "#4A3425", style: "man" },
    grandma: { bg: "#F3EAFA", shirt: "#8B5FA8", hair: "#B9C0CC", style: "grandma" },
    grandpa: { bg: "#E8F4EC", shirt: "#2E7D56", hair: "#B9C0CC", style: "grandpa" },
    sister: { bg: "#FEF0DC", shirt: "#E06D4A", hair: "#B8642E", style: "girl" },
    brother: { bg: "#E3F5F3", shirt: "#238088", hair: "#6E472B", style: "boy" },
    aunt: { bg: "#FBF1D8", shirt: "#C9822B", hair: "#5E3824", style: "woman" },
    uncle: { bg: "#EBF2F8", shirt: "#4A6FA5", hair: "#6B4C35", style: "man" },
  };

  const p = presets[key];
  if (!p) {
    return <TactileCompanionTypeVisual kind="family" className={className} />;
  }

  return (
    <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
      <rect x="2" y="2" width="32" height="32" rx="10" fill={p.bg} />

      {/* Back hair / bun / pigtails */}
      {p.style === "woman" && (
        <path d="M11 19C11 11.5 13.8 9 18 9C22.2 9 25 11.5 25 19V24H11V19Z" fill={p.hair} />
      )}
      {p.style === "grandma" && (
        <>
          <circle cx="18" cy="8.5" r="3.4" fill={p.hair} />
          <path d="M11.5 18C11.5 11.5 14.2 9.5 18 9.5C21.8 9.5 24.5 11.5 24.5 18V21H11.5V18Z" fill={p.hair} />
        </>
      )}
      {p.style === "girl" && (
        <>
          <circle cx="10.2" cy="17.5" r="3.2" fill={p.hair} />
          <circle cx="25.8" cy="17.5" r="3.2" fill={p.hair} />
          <circle cx="12.2" cy="15.2" r="1.3" fill="#DC593D" />
          <circle cx="23.8" cy="15.2" r="1.3" fill="#DC593D" />
        </>
      )}

      {/* Shoulders */}
      <path d="M9.5 32C10.5 26 13.6 24 18 24C22.4 24 25.5 26 26.5 32H9.5Z" fill={p.shirt} />

      {/* Face */}
      <circle cx="18" cy="17.5" r="6" fill="#FCE2C9" />

      {/* Front hair */}
      {p.style === "woman" && (
        <path d="M11.8 16.5C12.2 11.2 14.8 9.6 18 9.6C21.2 9.6 23.8 11.2 24.2 16.5C22 14 20 13.5 18 13.8C16 14 14 14.5 11.8 16.5Z" fill={p.hair} />
      )}
      {p.style === "grandma" && (
        <path d="M12 16C12.4 11.5 14.8 10 18 10C21.2 10 23.6 11.5 24 16C22 13.8 20 13.5 18 13.5C16 13.5 14 13.8 12 16Z" fill={p.hair} />
      )}
      {p.style === "girl" && (
        <path d="M12 16.5C12.2 11.4 14.8 10 18 10C21.2 10 23.8 11.4 24 16.5C21.8 14.2 19.6 14 18 14.2C16.2 14.4 14 14.8 12 16.5Z" fill={p.hair} />
      )}
      {(p.style === "man" || p.style === "boy") && (
        <path d="M12 16C12.3 11.2 14.8 9.8 18.2 9.8C21.5 9.8 23.8 11.4 24 15.8C22 13.6 19.8 13.2 17.8 13.6C15.8 14 13.8 13.8 12 16Z" fill={p.hair} />
      )}
      {p.style === "grandpa" && (
        <path d="M11.8 16.2C11.8 14 12.6 12.6 13.8 12.4M24.2 16.2C24.2 14 23.4 12.6 22.2 12.4" stroke={p.hair} strokeWidth="2.4" strokeLinecap="round" />
      )}

      {/* Eyes */}
      <circle cx="15.8" cy="17.6" r="0.95" fill="#241D18" />
      <circle cx="20.2" cy="17.6" r="0.95" fill="#241D18" />

      {/* Glasses for grandma/grandpa */}
      {(p.style === "grandma" || p.style === "grandpa") && (
        <g stroke="#6B5A4E" strokeWidth="1">
          <circle cx="15.6" cy="17.6" r="2.1" fill="#FFFDF9" fillOpacity="0.2" />
          <circle cx="20.4" cy="17.6" r="2.1" fill="#FFFDF9" fillOpacity="0.2" />
          <path d="M17.7 17.6H18.3" />
        </g>
      )}

      {/* Mustache for grandpa / soft smile */}
      {p.style === "grandpa" ? (
        <path d="M15.4 20.5C16.4 19.8 17.4 20 18 20.5C18.6 20 19.6 19.8 20.6 20.5" stroke={p.hair} strokeWidth="1.9" strokeLinecap="round" />
      ) : (
        <path d="M16.2 20.4C17 21.4 19 21.4 19.8 20.4" stroke="#9E4A2B" strokeWidth="1.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

/**
 * Colorful tactile spot icons for Storybook Step 6 favorite toy/item cards.
 */
export function TactileToyPresetVisual({
  kind,
  label,
  className = "h-10 w-10",
}: {
  kind?: "none" | "custom";
  label?: string;
  className?: string;
}) {
  if (kind === "none") {
    return <TactileCompanionTypeVisual kind="none" className={className} />;
  }
  if (kind === "custom") {
    return <TactilePraiseVisual icon="custom" className={className} />;
  }

  const text = (label || "").toLowerCase();

  // Teddy bear in scarf
  if (text.includes("мишк") || text.includes("ведмед") || text.includes("bear")) {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
        {/* Round bear ears */}
        <circle cx="15.5" cy="16" r="4.2" fill="#B5753F" />
        <circle cx="32.5" cy="16" r="4.2" fill="#B5753F" />
        <circle cx="15.5" cy="16" r="2" fill="#E8B888" />
        <circle cx="32.5" cy="16" r="2" fill="#E8B888" />
        {/* Bear head */}
        <circle cx="24" cy="23.5" r="10.2" fill="#C9884E" />
        <ellipse cx="24" cy="26.5" rx="4.8" ry="3.6" fill="#F7DEC1" />
        <circle cx="20.2" cy="21.5" r="1.45" fill="#241D18" />
        <circle cx="27.8" cy="21.5" r="1.45" fill="#241D18" />
        <ellipse cx="24" cy="25.2" rx="2.1" ry="1.4" fill="#4A2E1A" />
        {/* Cozy coral scarf */}
        <path
          d="M15.5 32.5C18.5 34.8 29.5 34.8 32.5 32.5"
          stroke="#DC593D"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path d="M27.5 33.5L29.5 38.5" stroke="#DC593D" strokeWidth="3.6" strokeLinecap="round" />
      </svg>
    );
  }

  // Silver compass
  if (text.includes("компас") || text.includes("compass")) {
    return <TactileStorybookVisual icon="compass" className={className} />;
  }

  // Wooden toy airplane
  if (text.includes("самол") || text.includes("літач") || text.includes("plane")) {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E8F4EC" />
        {/* Wings */}
        <path
          d="M21 14L27.5 23L21 34L17 32L20.5 24L17 16L21 14Z"
          fill="#246794"
        />
        {/* Fuselage */}
        <path
          d="M11 24C11 21.8 13.5 20.5 18 20.5H31.5C34 20.5 35.8 22 35.8 24C35.8 26 34 27.5 31.5 27.5H18C13.5 27.5 11 26.2 11 24Z"
          fill="#E2A45A"
          stroke="#8C5327"
          strokeWidth="1.7"
        />
        {/* Tail fin */}
        <path d="M12.5 21L10.5 16.5H14.5L16.2 20.8Z" fill="#DC593D" />
        {/* Propeller */}
        <path d="M36.5 18.5V29.5" stroke="#DC593D" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="36.2" cy="24" r="2" fill="#F2B94B" />
      </svg>
    );
  }

  // Knitted bunny
  if (text.includes("зайч") || text.includes("крол") || text.includes("bunny") || text.includes("rabbit")) {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={`${className} shrink-0`} aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#F3EAFA" />
        {/* Long knitted bunny ears */}
        <ellipse cx="19" cy="15.5" rx="3.5" ry="7.8" transform="rotate(-9 19 15.5)" fill="#FFFDF9" stroke="#C5B4D6" strokeWidth="1.5" />
        <ellipse cx="29" cy="15.5" rx="3.5" ry="7.8" transform="rotate(9 29 15.5)" fill="#FFFDF9" stroke="#C5B4D6" strokeWidth="1.5" />
        <ellipse cx="19" cy="16" rx="1.6" ry="4.8" transform="rotate(-9 19 16)" fill="#F5A9B8" />
        <ellipse cx="29" cy="16" rx="1.6" ry="4.8" transform="rotate(9 29 16)" fill="#F5A9B8" />
        {/* Head */}
        <ellipse cx="24" cy="28" rx="9.8" ry="8.4" fill="#FFFDF9" stroke="#C5B4D6" strokeWidth="1.5" />
        <circle cx="20.4" cy="26.5" r="1.4" fill="#241D18" />
        <circle cx="27.6" cy="26.5" r="1.4" fill="#241D18" />
        <circle cx="17.8" cy="29.4" r="1.8" fill="#F29B88" fillOpacity="0.5" />
        <circle cx="30.2" cy="29.4" r="1.8" fill="#F29B88" fillOpacity="0.5" />
        <ellipse cx="24" cy="29.2" rx="1.8" ry="1.2" fill="#DC593D" />
      </svg>
    );
  }

  return <TactilePraiseVisual icon="sparkles" className={className} />;
}

/**
 * Tactile age-step visual bars in warm butter/gold palette.
 */
export function TactileAgeVisual({ code, active }: { code: string; active: boolean }) {
  const blocks = code === "2-3" ? 1 : code === "4-5" ? 2 : 3;
  return (
    <div className="flex h-5 items-end gap-1" aria-hidden="true">
      {[1, 2, 3].map((idx) => (
        <span
          key={idx}
          className={`w-1.5 rounded-full transition ${
            idx <= blocks
              ? active
                ? "bg-[var(--color-butter-ink)]"
                : "bg-[#E2A93B]"
              : "bg-[var(--color-rule)]"
          }`}
          style={{ height: `${idx * 5 + 4}px` }}
        />
      ))}
    </div>
  );
}

/**
 * Handcrafted tactile photo-frame upload spot illustration.
 */
export function TactilePhotoUploadVisual({
  className = "h-12 w-12",
  variant = "sky",
}: {
  className?: string;
  variant?: "sky" | "sage" | "butter";
}) {
  const backFill =
    variant === "sage" ? "#C7E2D0" : variant === "butter" ? "#EEDCA9" : "#CDE0F0";
  const innerFill =
    variant === "sage" ? "#E8F4EC" : variant === "butter" ? "#FBF1D8" : "#EAF3FA";
  const strokeInk =
    variant === "sage" ? "#236B4B" : variant === "butter" ? "#9E5A14" : "#246794";

  return (
    <svg viewBox="0 0 64 64" fill="none" className={`${className} shrink-0`} aria-hidden="true">
      <rect x="12" y="10" width="40" height="44" rx="11" transform="rotate(5 32 32)" fill={backFill} />
      <rect
        x="10"
        y="11"
        width="40"
        height="44"
        rx="11"
        fill="#FFFDF9"
        stroke={strokeInk}
        strokeWidth="2.1"
      />
      <rect x="16" y="17" width="28" height="24" rx="6" fill={innerFill} />
      <circle cx="36" cy="24" r="3.2" fill="#F2B94B" />
      <circle cx="25.5" cy="27" r="4.5" fill={strokeInk} />
      <path d="M18.5 39.5C20 34 31 34 32.5 39.5H18.5Z" fill={strokeInk} />
      <circle cx="48" cy="46" r="10" fill="#DC593D" />
      <path
        d="M48 50.5V41.5M44.5 45L48 41.5L51.5 45"
        stroke="#FFFDF9"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Minimal step progress bar for multi-step open-canvas wizards.
 */
export function WizardProgress({
  currentIndex,
  total,
  label,
  onSelectStep,
  accentClass = "bg-[var(--color-sky-ink)]",
}: {
  currentIndex: number;
  total: number;
  label: string;
  onSelectStep?: (idx: number) => void;
  accentClass?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <span className="text-xs font-semibold tracking-[0.04em] text-[var(--color-muted)]">
        {label}
      </span>
      {total > 1 && (
        <div className="flex items-center gap-2" role="tablist" aria-label={label}>
          {Array.from({ length: total }).map((_, idx) => {
            const isCurrent = idx === currentIndex;
            const isDone = idx < currentIndex;
            const clickable = Boolean(onSelectStep) && idx < currentIndex;
            return (
              <button
                key={idx}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelectStep?.(idx)}
                aria-label={`Step ${idx + 1}`}
                aria-current={isCurrent ? "step" : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? `w-10 ${accentClass}`
                    : isDone
                    ? `w-6 ${accentClass} opacity-40 hover:opacity-75`
                    : "w-6 bg-[var(--color-rule)]"
                } ${clickable ? "cursor-pointer" : "cursor-default"}`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface TactileLightboxItem {
  src: string;
  title: string;
  desc?: string;
}

export function TactileLightbox({
  item,
  onClose,
}: {
  item: TactileLightboxItem | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-[24px] border border-[var(--color-rule)] bg-[var(--color-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)]/95 text-[var(--color-ink)] shadow-sm transition hover:bg-[var(--color-paper)]"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="flex max-h-[72vh] items-center justify-center overflow-hidden bg-[var(--color-paper-2)]">
          <img
            src={item.src}
            alt={item.title}
            className="max-h-[72vh] w-full object-contain"
          />
        </div>

        <div className="border-t border-[var(--color-rule)] px-5 py-4">
          <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
            {item.title}
          </h3>
          {item.desc && (
            <p className="mt-1 text-sm text-[var(--color-ink-2)]">{item.desc}</p>
          )}
        </div>
      </div>
    </div>
  );
}
