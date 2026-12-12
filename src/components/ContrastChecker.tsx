import {useMemo, useState} from 'react';
import {AlertTriangle, ArrowLeftRight, CheckCircle2, XCircle} from 'lucide-react';
import type {PaletteSwatch} from '../types/palette';
import {getContrastMetrics} from '../utils/colorEngine';

interface ContrastCheckerProps {
  swatches: PaletteSwatch[];
  fgSwatchId: string;
  bgSwatchId: string;
  onSelectPair: (fgId: string, bgId: string) => void;
}

type PairFilter = 'passing' | 'aaa' | 'all';

export function ContrastChecker({
  swatches,
  fgSwatchId,
  bgSwatchId,
  onSelectPair,
}: ContrastCheckerProps) {
  const [filter, setFilter] = useState<PairFilter>('passing');

  const fgSwatch =
    swatches.find((s) => s.id === fgSwatchId) ??
    swatches[swatches.length - 1] ??
    swatches[0];
  const bgSwatch =
    swatches.find((s) => s.id === bgSwatchId) ?? swatches[0] ?? fgSwatch;

  const activeMetrics = useMemo(() => {
    if (!fgSwatch || !bgSwatch) return null;
    return getContrastMetrics(fgSwatch.hex, bgSwatch.hex);
  }, [fgSwatch, bgSwatch]);

  const allPairs = useMemo(() => {
    const pairs: Array<{
      fg: PaletteSwatch;
      bg: PaletteSwatch;
      metrics: ReturnType<typeof getContrastMetrics>;
    }> = [];

    for (let i = 0; i < swatches.length; i++) {
      for (let j = i + 1; j < swatches.length; j++) {
        const a = swatches[i];
        const b = swatches[j];
        const metrics = getContrastMetrics(a.hex, b.hex);
        // Put the darker color as foreground by default for cleaner listing
        pairs.push({
          fg: a,
          bg: b,
          metrics,
        });
      }
    }

    return pairs.sort((x, y) => y.metrics.ratio - x.metrics.ratio);
  }, [swatches]);

  const filteredPairs = useMemo(() => {
    if (filter === 'aaa') {
      return allPairs.filter((p) => p.metrics.aaaNormal);
    }
    if (filter === 'passing') {
      return allPairs.filter((p) => p.metrics.aaLarge);
    }
    return allPairs;
  }, [allPairs, filter]);

  const renderGradeLabel = (grade: 'AAA Pass' | 'AA Pass' | 'AA Large' | 'Fail') => {
    if (grade === 'AAA Pass' || grade === 'AA Pass') {
      return (
        <span className="inline-flex items-center gap-1 font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{grade}</span>
        </span>
      );
    }
    if (grade === 'AA Large') {
      return (
        <span className="inline-flex items-center gap-1 font-medium text-amber-700 whitespace-nowrap">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{grade}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 font-medium text-red-700 whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Fail</span>
      </span>
    );
  };

  if (!fgSwatch || !bgSwatch || !activeMetrics) {
    return null;
  }

  return (
    <section
      id="contrast"
      className="flex h-full flex-col rounded-xl border border-slate-200 bg-white"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            WCAG Contrast Checker
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Inspect foreground and background accessibility ratios across your
            palette
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectPair(bgSwatch.id, fgSwatch.id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap cursor-pointer"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Swap Pair</span>
        </button>
      </div>

      {/* Interactive Pair Selector & Specimen */}
      <div className="border-b border-slate-200 p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contrast-fg"
              className="block text-xs font-medium text-slate-600"
            >
              Foreground (Text)
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-7 w-7 shrink-0 rounded-md border border-slate-900/15"
                style={{backgroundColor: fgSwatch.hex}}
              />
              <select
                id="contrast-fg"
                value={fgSwatch.id}
                onChange={(e) => onSelectPair(e.target.value, bgSwatch.id)}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-400 focus:outline-none cursor-pointer"
              >
                {swatches.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.hex}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="contrast-bg"
              className="block text-xs font-medium text-slate-600"
            >
              Background (Surface)
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-7 w-7 shrink-0 rounded-md border border-slate-900/15"
                style={{backgroundColor: bgSwatch.hex}}
              />
              <select
                id="contrast-bg"
                value={bgSwatch.id}
                onChange={(e) => onSelectPair(fgSwatch.id, e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-400 focus:outline-none cursor-pointer"
              >
                {swatches.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.hex}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Live Text Specimen + Exact WCAG Breakdown */}
        <div
          style={{
            backgroundColor: bgSwatch.hex,
            color: fgSwatch.hex,
          }}
          className="mt-4 rounded-xl border border-slate-200 px-5 py-4 transition-colors duration-150"
        >
          <p className="font-display text-lg font-bold tracking-tight">
            Large Display Heading — 18pt+ Bold
          </p>
          <p className="mt-1 text-sm leading-relaxed">
            Body copy specimen showing real legibility for UI labels, paragraphs,
            and documentation links at standard reading sizes.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3.5 text-xs">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {activeMetrics.formattedRatio}
            </span>
            {renderGradeLabel(activeMetrics.grade)}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span>
              Normal AA:{' '}
              <strong
                className={
                  activeMetrics.aaNormal ? 'text-emerald-700' : 'text-red-700'
                }
              >
                {activeMetrics.aaNormal ? 'Pass' : 'Fail'}
              </strong>
            </span>
            <span>
              Normal AAA:{' '}
              <strong
                className={
                  activeMetrics.aaaNormal ? 'text-emerald-700' : 'text-slate-500'
                }
              >
                {activeMetrics.aaaNormal ? 'Pass' : 'Fail'}
              </strong>
            </span>
            <span>
              Large AA:{' '}
              <strong
                className={
                  activeMetrics.aaLarge ? 'text-emerald-700' : 'text-red-700'
                }
              >
                {activeMetrics.aaLarge ? 'Pass' : 'Fail'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Ranked Accessible Combinations Table */}
      <div className="flex flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-2.5">
          <span className="text-xs font-medium text-slate-700">
            Palette Combinations
          </span>

          <div
            role="tablist"
            aria-label="Filter contrast pairs"
            className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5"
          >
            {(
              [
                {id: 'passing', label: 'AA Large+'},
                {id: 'aaa', label: 'AAA Only'},
                {id: 'all', label: 'All Pairs'},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[250px] overflow-y-auto">
          {filteredPairs.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              No extracted color pairs meet this threshold yet. Try dragging a
              pin toward a lighter highlight or darker shadow on the photo.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-200 bg-white text-[11px] font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2 font-medium">Pair</th>
                  <th className="px-3 py-2 text-right font-medium">Ratio</th>
                  <th className="px-5 py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPairs.map(({fg, bg, metrics}) => {
                  const isCurrent =
                    (fg.id === fgSwatch.id && bg.id === bgSwatch.id) ||
                    (fg.id === bgSwatch.id && bg.id === fgSwatch.id);

                  return (
                    <tr
                      key={`${fg.id}-${bg.id}`}
                      onClick={() => onSelectPair(fg.id, bg.id)}
                      className={`cursor-pointer transition-colors ${
                        isCurrent ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            style={{
                              backgroundColor: bg.hex,
                              color: fg.hex,
                            }}
                            className="inline-flex h-6 w-10 shrink-0 items-center justify-center rounded border border-slate-900/10 font-display text-[11px] font-bold"
                          >
                            Aa
                          </span>
                          <span className="truncate font-medium text-slate-800">
                            {fg.name}{' '}
                            <span className="font-normal text-slate-400">on</span>{' '}
                            {bg.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {metrics.formattedRatio}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {renderGradeLabel(metrics.grade)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
