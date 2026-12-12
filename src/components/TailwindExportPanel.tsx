import {Check, Copy} from 'lucide-react';
import type {PaletteSwatch, TailwindExportFormat} from '../types/palette';
import {
  generateTailwindExport,
  getExportTokenKey,
} from '../utils/colorEngine';

interface TailwindExportPanelProps {
  swatches: PaletteSwatch[];
  format: TailwindExportFormat;
  prefix: string;
  copiedConfig: boolean;
  copiedAllHex: boolean;
  onFormatChange: (format: TailwindExportFormat) => void;
  onPrefixChange: (prefix: string) => void;
  onCopyConfig: () => void;
  onCopyAllHex: () => void;
}

export function TailwindExportPanel({
  swatches,
  format,
  prefix,
  copiedConfig,
  copiedAllHex,
  onFormatChange,
  onPrefixChange,
  onCopyConfig,
  onCopyAllHex,
}: TailwindExportPanelProps) {
  const usedKeys = new Set<string>();
  const resolvedEntries = swatches.map((swatch, idx) => ({
    id: swatch.id,
    key: getExportTokenKey(swatch, idx, prefix, usedKeys),
    hex: swatch.hex.toUpperCase(),
  }));

  const rawCode = generateTailwindExport(swatches, format, prefix);

  return (
    <div id="export" className="rounded-xl border border-slate-200 bg-white">
      {/* Export Header & v4/v3 Segmented Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Tailwind CSS Export
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {format === 'v4'
              ? 'Paste directly into your global CSS file (e.g. src/index.css)'
              : 'Paste into your project tailwind.config.js file'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Tailwind CSS version"
          className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={format === 'v4'}
            onClick={() => onFormatChange('v4')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              format === 'v4'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            v4 @theme
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={format === 'v3'}
            onClick={() => onFormatChange('v3')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              format === 'v3'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            v3 config.js
          </button>
        </div>
      </div>

      {/* Prefix Input & Quick Copy Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="tailwind-prefix"
            className="text-xs font-medium text-slate-600 whitespace-nowrap"
          >
            Token prefix
          </label>
          <input
            id="tailwind-prefix"
            type="text"
            value={prefix}
            onChange={(e) => onPrefixChange(e.target.value)}
            placeholder="optional (e.g. brand)"
            spellCheck={false}
            className="w-44 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCopyAllHex}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              copiedAllHex
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {copiedAllHex ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied Hex List</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy All Hex</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onCopyConfig}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-slate-800 active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            {copiedConfig ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied Config</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Config</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Syntax-Highlighted Code Block */}
      <div className="overflow-x-auto bg-slate-50/40 px-5 py-4">
        <pre
          aria-label={rawCode}
          className="font-mono text-[13px] leading-6 text-slate-800"
        >
          {format === 'v4' ? (
            <code>
              <span className="text-slate-500">@import</span>{' '}
              <span className="text-emerald-700">&quot;tailwindcss&quot;</span>;
              {'\n\n'}
              <span className="text-slate-500">@theme</span> {'{\n'}
              {resolvedEntries.map((entry) => (
                <span key={entry.id} className="block">
                  {'  '}
                  <span className="text-slate-900">--color-{entry.key}</span>
                  <span className="text-slate-400">: </span>
                  <span
                    aria-hidden="true"
                    className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[2px] border border-slate-900/15 align-middle"
                    style={{backgroundColor: entry.hex}}
                  />
                  <span className="font-medium text-indigo-700">{entry.hex}</span>
                  <span className="text-slate-400">;</span>
                </span>
              ))}
              {'}'}
            </code>
          ) : (
            <code>
              <span className="text-slate-400">
                /** @type &#123;import(&apos;tailwindcss&apos;).Config&#125; */
              </span>
              {'\n'}
              <span className="text-slate-500">export default</span> {'{\n'}
              {'  theme: {\n'}
              {'    extend: {\n'}
              {'      colors: {\n'}
              {resolvedEntries.map((entry) => (
                <span key={entry.id} className="block">
                  {'        '}
                  <span className="text-slate-900">&quot;{entry.key}&quot;</span>
                  <span className="text-slate-400">: </span>
                  <span
                    aria-hidden="true"
                    className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[2px] border border-slate-900/15 align-middle"
                    style={{backgroundColor: entry.hex}}
                  />
                  <span className="font-medium text-indigo-700">
                    &quot;{entry.hex}&quot;
                  </span>
                  <span className="text-slate-400">,</span>
                </span>
              ))}
              {'      },\n'}
              {'    },\n'}
              {'  },\n'}
              {'}'};
            </code>
          )}
        </pre>
      </div>

      {/* Usage Hint Footer */}
      {resolvedEntries.length > 0 && (
        <div className="border-t border-slate-200 px-5 py-2.5 text-xs text-slate-500">
          Ready to use as{' '}
          <span className="font-mono text-slate-700">
            bg-{resolvedEntries[0].key}
          </span>
          ,{' '}
          <span className="font-mono text-slate-700">
            text-{resolvedEntries[Math.min(1, resolvedEntries.length - 1)].key}
          </span>
          , or{' '}
          <span className="font-mono text-slate-700">
            border-{resolvedEntries[Math.min(2, resolvedEntries.length - 1)].key}
          </span>
        </div>
      )}
    </div>
  );
}
