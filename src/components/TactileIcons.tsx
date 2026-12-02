import React from "react";

interface IconProps {
  className?: string;
}

/**
 * Handcrafted multi-tone tactile SVG spot icons inspired by paper cutouts
 * and Montessori toys. All colours belong to the locked VideoVitannya palette.
 */

export function IconVideoGift({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="14" width="52" height="38" rx="13" fill="#CDE0F0" />
      <rect x="10" y="18" width="44" height="30" rx="10" fill="#246794" />
      <path d="M27 26.5C27 24.9 28.8 23.9 30.2 24.8L41.4 31.3C42.7 32.1 42.7 33.9 41.4 34.7L30.2 41.2C28.8 42.1 27 41.1 27 39.5V26.5Z" fill="#FFFDF9" />
      {/* Warm star accent */}
      <path d="M49 9L51.1 13.7L56 15.5L51.1 17.3L49 22L46.9 17.3L42 15.5L46.9 13.7L49 9Z" fill="#F2B94B" />
      <circle cx="15" cy="12" r="3" fill="#DC593D" />
    </svg>
  );
}

export function IconStorybook({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Book cover base */}
      <rect x="7" y="16" width="50" height="36" rx="10" fill="#EEDCA9" />
      {/* Left page */}
      <path d="M12 18C12 15.8 13.8 14 16 14H29C30.7 14 32 15.3 32 17V47C32 45.3 30.7 44 29 44H16C13.8 44 12 42.2 12 40V18Z" fill="#FFFDF9" />
      {/* Right page */}
      <path d="M52 18C52 15.8 50.2 14 48 14H35C33.3 14 32 15.3 32 17V47C32 45.3 33.3 44 35 44H48C50.2 44 52 42.2 52 40V18Z" fill="#FAF6EE" />
      {/* Text lines left */}
      <rect x="17" y="22" width="10" height="3" rx="1.5" fill="#DC593D" />
      <rect x="17" y="29" width="11" height="2.5" rx="1.25" fill="#B5A495" />
      <rect x="17" y="34" width="8" height="2.5" rx="1.25" fill="#B5A495" />
      {/* Little illustration right */}
      <circle cx="42" cy="27" r="5" fill="#F2B94B" />
      <path d="M36 39C37.5 34.5 46.5 34.5 48 39H36Z" fill="#236B4B" />
      {/* Ribbon bookmark */}
      <path d="M30 44H34V54L32 52L30 54V44Z" fill="#DC593D" />
    </svg>
  );
}

export function IconLivingPhoto({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Tilted back photo */}
      <rect x="15" y="10" width="38" height="42" rx="10" transform="rotate(6 34 31)" fill="#C7E2D0" />
      {/* Front polaroid card */}
      <rect x="10" y="13" width="38" height="42" rx="10" fill="#FFFDF9" stroke="#C7E2D0" strokeWidth="2" />
      <rect x="15" y="18" width="28" height="24" rx="6" fill="#E8F4EC" />
      {/* Portrait silhouette + sun */}
      <circle cx="35" cy="24" r="3" fill="#F2B94B" />
      <circle cx="25" cy="27" r="4.5" fill="#236B4B" />
      <path d="M18 40C19.5 34.5 30.5 34.5 32 40H18Z" fill="#236B4B" />
      {/* Motion sparkles */}
      <path d="M51 18C54 21 54 27 51 30" stroke="#DC593D" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M55 21C57 23 57 25 55 27" stroke="#F2B94B" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconPreviewEye({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#FDEBE6" />
      <path d="M10 24C13.5 17.5 18.4 14.5 24 14.5C29.6 14.5 34.5 17.5 38 24C34.5 30.5 29.6 33.5 24 33.5C18.4 33.5 13.5 30.5 10 24Z" fill="#FFFDF9" stroke="#DC593D" strokeWidth="2.4" />
      <circle cx="24" cy="24" r="5" fill="#DC593D" />
      <circle cx="25.8" cy="22.2" r="1.6" fill="#FFFDF9" />
    </svg>
  );
}

export function IconPrivacyShield({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#E8F4EC" />
      <path d="M24 11L35 15.5V23.5C35 30.2 30.4 35.4 24 37.5C17.6 35.4 13 30.2 13 23.5V15.5L24 11Z" fill="#236B4B" />
      <path d="M19.5 24L22.6 27.1L29 20.5" stroke="#FFFDF9" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconOneTimePay({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
      <rect x="11" y="15" width="26" height="18" rx="5" fill="#FFFDF9" stroke="#9E5A14" strokeWidth="2.2" />
      <rect x="11" y="20" width="26" height="4" fill="#F2B94B" />
      <circle cx="31" cy="28" r="2.2" fill="#DC593D" />
    </svg>
  );
}

export function IconDeliverySend({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#EAF3FA" />
      <path d="M12 24.5L35 14L29.5 34.5L22.5 27.5L12 24.5Z" fill="#246794" />
      <path d="M22.5 27.5L35 14L24.5 29.8L22.5 34V27.5Z" fill="#CDE0F0" />
    </svg>
  );
}

export function IconStepDetails({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="16" fill="#FDEBE6" />
      <rect x="15" y="15" width="26" height="26" rx="7" fill="#FFFDF9" stroke="#DC593D" strokeWidth="2" />
      <rect x="20" y="21" width="16" height="3" rx="1.5" fill="#DC593D" />
      <rect x="20" y="27" width="12" height="2.5" rx="1.25" fill="#C4B6A8" />
      <rect x="20" y="32" width="9" height="2.5" rx="1.25" fill="#C4B6A8" />
      <circle cx="39" cy="17" r="5" fill="#F2B94B" />
    </svg>
  );
}

export function IconStepPreview({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="16" fill="#EAF3FA" />
      <rect x="13" y="17" width="30" height="22" rx="7" fill="#246794" />
      <path d="M25 23.5C25 22.3 26.3 21.6 27.3 22.2L34.5 26.7C35.4 27.3 35.4 28.7 34.5 29.3L27.3 33.8C26.3 34.4 25 33.7 25 32.5V23.5Z" fill="#FFFDF9" />
      <circle cx="40" cy="16" r="4.5" fill="#F2B94B" />
    </svg>
  );
}

export function IconStepPay({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="16" fill="#FBF1D8" />
      <rect x="13" y="18" width="30" height="20" rx="6" fill="#FFFDF9" stroke="#9E5A14" strokeWidth="2" />
      <rect x="13" y="23" width="30" height="4.5" fill="#F2B94B" />
      <path d="M33 32L35.2 34.2L39.5 29.8" stroke="#236B4B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconStepReceive({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="16" fill="#E8F4EC" />
      <rect x="15" y="24" width="26" height="17" rx="5" fill="#236B4B" />
      <rect x="13" y="19" width="30" height="6" rx="3" fill="#DC593D" />
      <rect x="26" y="19" width="4" height="22" fill="#F2B94B" />
      <path d="M28 19C24 19 20 16.5 21 14C22 12 26 14 28 19Z" fill="#F2B94B" />
      <path d="M28 19C32 19 36 16.5 35 14C34 12 30 14 28 19Z" fill="#F2B94B" />
    </svg>
  );
}

export function IconForKids({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="16" fill="#FBF1D8" />
      {/* Warm star + little gift */}
      <path
        d="M28 13L31.4 20.6L39.6 21.6L33.5 27.2L35.1 35.3L28 31.2L20.9 35.3L22.5 27.2L16.4 21.6L24.6 20.6L28 13Z"
        fill="#F2B94B"
        stroke="#9E5A14"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="39" r="4" fill="#DC593D" />
      <circle cx="16" cy="38" r="2.8" fill="#246794" />
    </svg>
  );
}

export function IconForAdults({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="16" fill="#E8F4EC" />
      {/* Warm festive card / envelope with heart */}
      <rect x="14" y="18" width="28" height="21" rx="6" fill="#FFFDF9" stroke="#236B4B" strokeWidth="2" />
      <path d="M15.5 20.5L28 30L40.5 20.5" stroke="#236B4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="27" r="4.2" fill="#DC593D" />
      <circle cx="40" cy="14" r="3" fill="#F2B94B" />
    </svg>
  );
}

export function IconPriceTag({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="16" fill="#FDEBE6" />
      <path
        d="M17 20C17 17.8 18.8 16 21 16H30.5C31.6 16 32.6 16.4 33.3 17.2L41.8 25.7C43.4 27.3 43.4 29.8 41.8 31.4L33.4 39.8C31.8 41.4 29.3 41.4 27.7 39.8L19.2 31.3C18.4 30.6 18 29.6 18 28.5V20Z"
        fill="#FFFDF9"
        stroke="#DC593D"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="22.5" r="2.5" fill="#F2B94B" />
      <path d="M27.5 29.5L31.5 25.5" stroke="#DC593D" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconPalette({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#FBF1D8" />
      <path
        d="M24 11C16.8 11 11 16.4 11 23.2C11 30 16.5 35.5 23.2 35.5H25.2C27.2 35.5 28.5 34 28.5 32.3C28.5 31.3 28.1 30.5 27.6 29.8C27.1 29.1 27.5 28 28.4 28H30.5C34.2 28 37 25.1 37 21.5C37 15.6 31.2 11 24 11Z"
        fill="#FFFDF9"
        stroke="#9E5A14"
        strokeWidth="2"
      />
      <circle cx="17.5" cy="21" r="2.2" fill="#DC593D" />
      <circle cx="22.5" cy="17" r="2.2" fill="#F2B94B" />
      <circle cx="29" cy="18" r="2.2" fill="#246794" />
      <circle cx="31.5" cy="23" r="2.2" fill="#236B4B" />
    </svg>
  );
}

export function IconBookLayouts({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#FDEBE6" />
      <rect x="11" y="14" width="12" height="20" rx="3" fill="#FFFDF9" stroke="#DC593D" strokeWidth="1.8" />
      <rect x="14" y="18" width="6" height="6" rx="1.5" fill="#F2B94B" />
      <rect x="14" y="27" width="6" height="2" rx="1" fill="#C4B6A8" />
      <rect x="25" y="14" width="12" height="20" rx="3" fill="#FFFDF9" stroke="#DC593D" strokeWidth="1.8" />
      <rect x="28" y="17" width="6" height="14" rx="1.5" fill="#CDE0F0" />
    </svg>
  );
}

export function IconVoiceName({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#FFFDF9" />
      <path d="M12 18C12 14.7 14.7 12 18 12H30C33.3 12 36 14.7 36 18V26C36 29.3 33.3 32 30 32H22L15 37V32H18C14.7 32 12 29.3 12 26V18Z" fill="#CDE0F0" stroke="#246794" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M19 20.5V23.5M24 18V26M29 20.5V23.5" stroke="#246794" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function IconBookPhoto({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#FFFDF9" />
      <rect x="10" y="13" width="28" height="22" rx="5" fill="#FBF1D8" stroke="#9E5A14" strokeWidth="1.9" />
      <line x1="24" y1="13" x2="24" y2="35" stroke="#9E5A14" strokeWidth="1.6" />
      <rect x="13" y="17" width="8" height="9" rx="2" fill="#DC593D" />
      <circle cx="17" cy="20.2" r="1.6" fill="#FFFDF9" />
      <path d="M27 19H34M27 24H33M27 29H31" stroke="#9E5A14" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconGiftPreview({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#FFFDF9" />
      <rect x="13" y="21" width="22" height="14" rx="4" fill="#DC593D" />
      <rect x="11" y="17" width="26" height="5.5" rx="2.75" fill="#F2B94B" />
      <rect x="22" y="17" width="4" height="18" fill="#FFFDF9" />
      <path d="M24 17C20.5 17 17.5 14.8 18.5 12.8C19.4 11 22.5 12.8 24 17Z" fill="#F2B94B" />
      <path d="M24 17C27.5 17 30.5 14.8 29.5 12.8C28.6 11 25.5 12.8 24 17Z" fill="#F2B94B" />
    </svg>
  );
}

export function HandUnderline({ className = "w-full h-3" }: IconProps) {
  return (
    <svg viewBox="0 0 220 14" fill="none" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path
        d="M3 10.5C52 3.5 146 2.2 217 9.5"
        stroke="#F2B94B"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
