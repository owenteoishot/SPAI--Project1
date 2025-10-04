/**
 * Global module declarations to silence TypeScript/Vite import-analysis warnings
 * for dynamic CDN imports and optional @mediapipe/pose package.
 *
 * This file tells TypeScript to treat these modules as "any". For production,
 * replace with proper type definitions or install the official package types.
 */

/* Allow importing the ESM bundle directly from the CDN URL used in the hook */
declare module "https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js";

/* Fallback declaration if someone installs @mediapipe/pose via npm */
declare module "@mediapipe/pose";

/* Allow importing static image assets (PNG/JPG/SVG) without type errors */
declare module '*.png';
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.svg';
declare module '*.webp';
