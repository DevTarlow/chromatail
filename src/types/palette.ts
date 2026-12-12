export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface LabColor {
  l: number;
  a: number;
  b: number;
}

export interface PaletteSwatch {
  id: string;
  name: string;
  hex: string;
  /** Normalized [0..1] X coordinate on the photo */
  x: number;
  /** Normalized [0..1] Y coordinate on the photo */
  y: number;
  /** Percentage share of pixels represented by this swatch (0-100) */
  prominence: number;
  /** When locked, changing count or re-running extraction keeps this swatch */
  locked: boolean;
}

export interface PhotoAsset {
  url: string;
  name: string;
  width: number;
  height: number;
  fileSize: number;
}

export type TailwindExportFormat = 'v4' | 'v3';

export interface RoleMapping {
  background: string;
  surface: string;
  ink: string;
  primary: string;
  accent: string;
}

export interface ContrastMetrics {
  ratio: number;
  formattedRatio: string;
  aaNormal: boolean;
  aaaNormal: boolean;
  aaLarge: boolean;
  aaaLarge: boolean;
  grade: 'AAA Pass' | 'AA Pass' | 'AA Large' | 'Fail';
}
