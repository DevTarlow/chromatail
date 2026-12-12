import {ArrowRight, RefreshCw, Wand2} from 'lucide-react';
import type {PaletteSwatch, RoleMapping} from '../types/palette';
import {
  getContrastMetrics,
  getReadableTextColor,
  hexToRgb,
} from '../utils/colorEngine';

interface LiveUiPreviewProps {
  swatches: PaletteSwatch[];
  roleMapping: RoleMapping;
  onChangeRole: (role: keyof RoleMapping, swatchId: string) => void;
  onAutoBalanceRoles: () => void;
  onCycleRoles: () => void;
}

const ROLE_LABELS: Array<{key: keyof RoleMapping; label: string}> = [
  {key: 'background', label: 'Background'},
  {key: 'surface', label: 'Surface'},
  {key: 'ink', label: 'Text'},
  {key: 'primary', label: 'Primary'},
  {key: 'accent', label: 'Accent'},
];

function rgbaWithAlpha(hex: string, alpha: number): string {
  const {r, g, b} = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function LiveUiPreview({
  swatches,
  roleMapping,
  onChangeRole,
  onAutoBalanceRoles,
  onCycleRoles,
}: LiveUiPreviewProps) {
  const resolveHex = (swatchId: string, fallbackIndex = 0): string => {
    const found = swatches.find((s) => s.id === swatchId);
    return found?.hex ?? swatches[fallbackIndex]?.hex ?? '#0F172A';
  };

  const bgHex = resolveHex(roleMapping.background, 0);
  const surfaceHex = resolveHex(roleMapping.surface, 1);
  const inkHex = resolveHex(roleMapping.ink, swatches.length - 1);
  const primaryHex = resolveHex(roleMapping.primary, 2);
  const accentHex = resolveHex(roleMapping.accent, 3);

  const primaryBtnText = getReadableTextColor(primaryHex);
  const surfaceText = getReadableTextColor(surfaceHex);
  const bodyContrast = getContrastMetrics(inkHex, bgHex);
  const primaryContrast = getContrastMetrics(primaryBtnText, primaryHex);

  return (
    <section
      id="preview"
      className="flex h-full flex-col rounded-xl border border-slate-200 bg-white"
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Live UI Preview
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            See your extracted colors applied to real web components
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCycleRoles}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cycle Roles</span>
          </button>

          <button
            type="button"
            onClick={onAutoBalanceRoles}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Auto Balance</span>
          </button>
        </div>
      </div>

      {/* Role Mapping Selectors */}
      <div className="grid grid-cols-2 gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3 sm:grid-cols-5">
        {ROLE_LABELS.map(({key, label}) => {
          const currentId = roleMapping[key];
          const currentHex = resolveHex(currentId);
          return (
            <div key={key} className="min-w-0">
              <label
                htmlFor={`role-select-${key}`}
                className="block text-[11px] font-medium text-slate-500"
              >
                {label}
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 rounded border border-slate-900/15"
                  style={{backgroundColor: currentHex}}
                />
                <select
                  id={`role-select-${key}`}
                  value={currentId}
                  onChange={(e) => onChangeRole(key, e.target.value)}
                  className="min-w-0 flex-1 truncate rounded-md border border-slate-200 bg-white px-1.5 py-1 font-mono text-[11px] text-slate-800 focus:border-slate-400 focus:outline-none cursor-pointer"
                >
                  {swatches.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.hex})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Preview Canvas */}
      <div className="flex-1 p-5">
        <div
          style={{
            backgroundColor: bgHex,
            color: inkHex,
            borderColor: rgbaWithAlpha(inkHex, 0.16),
          }}
          className="overflow-hidden rounded-xl border transition-colors duration-150"
        >
          {/* Preview Mini Top Bar */}
          <div
            style={{borderColor: rgbaWithAlpha(inkHex, 0.12)}}
            className="flex items-center justify-between gap-4 border-b px-5 py-3.5"
          >
            <span className="font-display text-sm font-bold tracking-tight whitespace-nowrap">
              Atelier North
            </span>
            <div
              style={{color: rgbaWithAlpha(inkHex, 0.72)}}
              className="hidden sm:flex items-center gap-5 text-xs font-medium"
            >
              <span>Journal</span>
              <span>Archive</span>
              <span>Pricing</span>
            </div>
            <span
              style={{
                backgroundColor: primaryHex,
                color: primaryBtnText,
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap"
            >
              Get Started
            </span>
          </div>

          {/* Preview Body */}
          <div className="p-6">
            <p
              style={{color: accentHex}}
              className="text-xs font-semibold tracking-tight"
            >
              Seasonal Collection · Issue 04
            </p>
            <h3 className="mt-2 max-w-md font-display text-2xl font-bold leading-snug tracking-tight">
              Color systems extracted straight from natural photography
            </h3>
            <p
              style={{color: rgbaWithAlpha(inkHex, 0.78)}}
              className="mt-2.5 max-w-lg text-sm leading-relaxed"
            >
              Evaluate heading legibility, surface separation, and primary action
              emphasis before pasting your final Tailwind tokens into production.
            </p>

            {/* Buttons Row */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span
                style={{
                  backgroundColor: primaryHex,
                  color: primaryBtnText,
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap"
              >
                <span>Explore Release</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span
                style={{
                  borderColor: rgbaWithAlpha(inkHex, 0.25),
                  color: inkHex,
                }}
                className="inline-flex items-center rounded-lg border px-4 py-2 text-xs font-medium whitespace-nowrap"
              >
                Read Documentation
              </span>
            </div>

            {/* Surface Feature Strip */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div
                style={{
                  backgroundColor: surfaceHex,
                  color: surfaceText,
                  borderColor: rgbaWithAlpha(surfaceText, 0.14),
                }}
                className="rounded-lg border p-4"
              >
                <p
                  style={{color: rgbaWithAlpha(surfaceText, 0.7)}}
                  className="text-xs font-medium"
                >
                  Surface Layer
                </p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums">
                  {bodyContrast.formattedRatio}
                </p>
                <p
                  style={{color: rgbaWithAlpha(surfaceText, 0.78)}}
                  className="mt-1 text-xs"
                >
                  Body text on canvas ({bodyContrast.grade})
                </p>
              </div>

              <div
                style={{
                  backgroundColor: surfaceHex,
                  color: surfaceText,
                  borderColor: rgbaWithAlpha(surfaceText, 0.14),
                }}
                className="rounded-lg border p-4"
              >
                <p
                  style={{color: rgbaWithAlpha(surfaceText, 0.7)}}
                  className="text-xs font-medium"
                >
                  Primary CTA Contrast
                </p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums">
                  {primaryContrast.formattedRatio}
                </p>
                <p
                  style={{color: rgbaWithAlpha(surfaceText, 0.78)}}
                  className="mt-1 text-xs"
                >
                  Auto button label ({primaryContrast.grade})
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
