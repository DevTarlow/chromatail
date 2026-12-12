import {Check, Copy, Lock, Unlock} from 'lucide-react';
import type {PaletteSwatch} from '../types/palette';
import {
  getReadableTextColor,
  hexToRgb,
  rgbToHsl,
  sanitizeTokenName,
} from '../utils/colorEngine';

interface SwatchListProps {
  swatches: PaletteSwatch[];
  hoveredSwatchId: string | null;
  selectedSwatchId: string | null;
  copiedSwatchId: string | null;
  onCopyHex: (swatch: PaletteSwatch) => void;
  onRenameSwatch: (swatchId: string, newName: string) => void;
  onToggleLock: (swatchId: string) => void;
  onHoverSwatch: (swatchId: string | null) => void;
  onSelectSwatch: (swatchId: string) => void;
}

export function SwatchList({
  swatches,
  hoveredSwatchId,
  selectedSwatchId,
  copiedSwatchId,
  onCopyHex,
  onRenameSwatch,
  onToggleLock,
  onHoverSwatch,
  onSelectSwatch,
}: SwatchListProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Extracted Palette
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click any swatch or hex code to copy · Rename tokens inline
          </p>
        </div>

        <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
          {swatches.length} colors
        </span>
      </div>

      {/* Continuous Palette Strip Preview */}
      <div
        className="flex h-3 w-full overflow-hidden border-b border-slate-200"
        aria-hidden="true"
      >
        {swatches.map((swatch) => (
          <div
            key={swatch.id}
            style={{
              backgroundColor: swatch.hex,
              flexGrow: Math.max(swatch.prominence, 6),
            }}
            className="h-full transition-[flex-grow] duration-200"
          />
        ))}
      </div>

      {/* Hairline-Divided Swatch Rows */}
      <ul className="divide-y divide-slate-200">
        {swatches.map((swatch, index) => {
          const isCopied = copiedSwatchId === swatch.id;
          const isHighlighted =
            hoveredSwatchId === swatch.id || selectedSwatchId === swatch.id;
          const textColor = getReadableTextColor(swatch.hex);
          const rgb = hexToRgb(swatch.hex);
          const hsl = rgbToHsl(rgb);

          return (
            <li
              key={swatch.id}
              onMouseEnter={() => onHoverSwatch(swatch.id)}
              onMouseLeave={() => onHoverSwatch(null)}
              onClick={() => onSelectSwatch(swatch.id)}
              className={`flex items-center justify-between gap-4 px-5 py-3 transition-colors duration-150 ${
                isHighlighted ? 'bg-slate-50' : 'bg-white hover:bg-slate-50/70'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {/* Clickable Color Block for Instant 1-Click Hex Copy */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopyHex(swatch);
                  }}
                  title={`Copy ${swatch.hex}`}
                  aria-label={`Copy hex color ${swatch.hex} for ${swatch.name}`}
                  style={{
                    backgroundColor: swatch.hex,
                    color: textColor,
                  }}
                  className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg border border-slate-900/10 font-mono text-xs font-semibold tabular-nums transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer"
                >
                  {isCopied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </button>

                {/* Editable Token Name + Unboxed Color Readout */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <label className="sr-only" htmlFor={`token-${swatch.id}`}>
                      Tailwind token name for swatch {index + 1}
                    </label>
                    <input
                      id={`token-${swatch.id}`}
                      type="text"
                      value={swatch.name}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onRenameSwatch(swatch.id, e.target.value)}
                      onBlur={(e) => {
                        const clean = sanitizeTokenName(e.target.value);
                        if (!clean) {
                          onRenameSwatch(swatch.id, `color-${index + 1}`);
                        } else if (clean !== e.target.value) {
                          onRenameSwatch(swatch.id, clean);
                        }
                      }}
                      spellCheck={false}
                      className="w-full max-w-[160px] rounded px-1.5 py-0.5 -ml-1.5 font-display text-sm font-semibold text-slate-900 bg-transparent hover:bg-slate-100 focus:bg-white focus:ring-1 focus:ring-slate-300 focus:outline-none transition-colors"
                    />
                    <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {swatch.prominence}%
                    </span>
                  </div>

                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 tabular-nums">
                    rgb({rgb.r}, {rgb.g}, {rgb.b}) · hsl({hsl.h}°, {hsl.s}%,{' '}
                    {hsl.l}%)
                  </p>
                </div>
              </div>

              {/* Single-Click Hex Copy & Lock Controls */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopyHex(swatch);
                  }}
                  aria-label={`Copy ${swatch.hex}`}
                  className={`inline-flex min-w-[104px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    isCopied
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <span>{swatch.hex}</span>
                      <Copy
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLock(swatch.id);
                  }}
                  aria-label={
                    swatch.locked
                      ? `Unlock ${swatch.name}`
                      : `Lock ${swatch.name} pin`
                  }
                  title={
                    swatch.locked
                      ? 'Pinned — stays fixed when swatch count changes'
                      : 'Lock swatch when changing count'
                  }
                  aria-pressed={swatch.locked}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-150 cursor-pointer ${
                    swatch.locked
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-transparent text-slate-400 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  {swatch.locked ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
