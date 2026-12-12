import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {AlertCircle, Check} from 'lucide-react';
import {ContrastChecker} from './components/ContrastChecker';
import {Header} from './components/Header';
import {LiveUiPreview} from './components/LiveUiPreview';
import {PhotoCanvas} from './components/PhotoCanvas';
import {SwatchList} from './components/SwatchList';
import {TailwindExportPanel} from './components/TailwindExportPanel';
import {UploadDropzone} from './components/UploadDropzone';
import type {
  PaletteSwatch,
  PhotoAsset,
  RoleMapping,
  TailwindExportFormat,
} from './types/palette';
import {
  buildInitialRoleMapping,
  copyTextToClipboard,
  extractDominantPalette,
  generateTailwindExport,
  samplePixelHex,
} from './utils/colorEngine';

const DEFAULT_SWATCH_COUNT = 6;
const MAX_CANVAS_EDGE = 1400;

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [photo, setPhoto] = useState<PhotoAsset | null>(null);
  const [swatches, setSwatches] = useState<PaletteSwatch[]>([]);
  const [swatchCount, setSwatchCount] = useState<number>(DEFAULT_SWATCH_COUNT);
  const [format, setFormat] = useState<TailwindExportFormat>('v4');
  const [prefix, setPrefix] = useState<string>('');
  const [roleMapping, setRoleMapping] = useState<RoleMapping>({
    background: '',
    surface: '',
    ink: '',
    primary: '',
    accent: '',
  });
  const [contrastPair, setContrastPair] = useState<{fg: string; bg: string}>({
    fg: '',
    bg: '',
  });

  const [hoveredSwatchId, setHoveredSwatchId] = useState<string | null>(null);
  const [selectedSwatchId, setSelectedSwatchId] = useState<string | null>(null);
  const [copiedSwatchId, setCopiedSwatchId] = useState<string | null>(null);
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [copiedAllHex, setCopiedAllHex] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 1800);
  }, []);

  const syncDerivedMappings = useCallback((nextSwatches: PaletteSwatch[]) => {
    const initialRoles = buildInitialRoleMapping(nextSwatches);
    setRoleMapping(initialRoles);
    setContrastPair({
      fg: initialRoles.ink,
      bg: initialRoles.background,
    });
  }, []);

  const loadPhotoFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setError(
          'Please select a valid image file (PNG, JPG, WebP, GIF, or AVIF).'
        );
        return;
      }

      setError(null);
      setIsProcessing(true);

      const nextUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        try {
          const scale = Math.min(
            1,
            MAX_CANVAS_EDGE / Math.max(img.naturalWidth, img.naturalHeight)
          );
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          const ctx = canvas.getContext('2d', {willReadFrequently: true});
          if (!ctx) {
            throw new Error('Canvas rendering context unavailable.');
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          sourceCanvasRef.current = canvas;

          if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
          }
          objectUrlRef.current = nextUrl;

          const extracted = extractDominantPalette(canvas, swatchCount, []);
          setPhoto({
            url: nextUrl,
            name: file.name || 'pasted-image.png',
            width: img.naturalWidth,
            height: img.naturalHeight,
            fileSize: file.size,
          });
          setSwatches(extracted);
          setSelectedSwatchId(extracted[0]?.id ?? null);
          syncDerivedMappings(extracted);
        } catch {
          URL.revokeObjectURL(nextUrl);
          setError(
            'Unable to analyze pixels from this image. Try another PNG or JPG file.'
          );
        } finally {
          setIsProcessing(false);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        setIsProcessing(false);
        setError(
          'Could not read that image file. Please try a standard PNG, JPG, or WebP photo.'
        );
      };

      img.src = nextUrl;
    },
    [swatchCount, syncDerivedMappings]
  );

  // Global clipboard paste support (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const items = event.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            loadPhotoFile(blob);
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPhotoFile]);

  // Cleanup Object URL and toast timers on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const triggerFileDialog = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      loadPhotoFile(file);
    }
    // Reset input value so picking the same filename again still triggers onChange
    event.target.value = '';
  };

  const handleSwatchCountChange = useCallback(
    (nextCount: number) => {
      setSwatchCount(nextCount);
      const canvas = sourceCanvasRef.current;
      if (!canvas) return;

      const locked = swatches.filter((s) => s.locked);
      const nextSwatches = extractDominantPalette(canvas, nextCount, locked);
      setSwatches(nextSwatches);

      // Keep valid role mappings or rebalance if referenced IDs disappeared
      const validIds = new Set(nextSwatches.map((s) => s.id));
      const fallbackRoles = buildInitialRoleMapping(nextSwatches);
      setRoleMapping((prev) => ({
        background: validIds.has(prev.background)
          ? prev.background
          : fallbackRoles.background,
        surface: validIds.has(prev.surface) ? prev.surface : fallbackRoles.surface,
        ink: validIds.has(prev.ink) ? prev.ink : fallbackRoles.ink,
        primary: validIds.has(prev.primary) ? prev.primary : fallbackRoles.primary,
        accent: validIds.has(prev.accent) ? prev.accent : fallbackRoles.accent,
      }));
      setContrastPair((prev) => ({
        fg: validIds.has(prev.fg) ? prev.fg : fallbackRoles.ink,
        bg: validIds.has(prev.bg) ? prev.bg : fallbackRoles.background,
      }));
    },
    [swatches]
  );

  const handlePinMove = useCallback(
    (swatchId: string, normX: number, normY: number) => {
      const canvas = sourceCanvasRef.current;
      if (!canvas) return;

      const sampledHex = samplePixelHex(canvas, normX, normY);
      setSwatches((prev) =>
        prev.map((swatch) =>
          swatch.id === swatchId
            ? {
                ...swatch,
                x: normX,
                y: normY,
                hex: sampledHex,
                locked: true,
              }
            : swatch
        )
      );
    },
    []
  );

  const handleResetPins = useCallback(() => {
    const canvas = sourceCanvasRef.current;
    if (!canvas) return;
    const fresh = extractDominantPalette(canvas, swatchCount, []);
    setSwatches(fresh);
    setSelectedSwatchId(fresh[0]?.id ?? null);
    syncDerivedMappings(fresh);
    showToast('Pins reset to dominant colors');
  }, [swatchCount, syncDerivedMappings, showToast]);

  const handleRenameSwatch = useCallback((swatchId: string, newName: string) => {
    setSwatches((prev) =>
      prev.map((s) => (s.id === swatchId ? {...s, name: newName} : s))
    );
  }, []);

  const handleToggleLock = useCallback((swatchId: string) => {
    setSwatches((prev) =>
      prev.map((s) => (s.id === swatchId ? {...s, locked: !s.locked} : s))
    );
  }, []);

  const handleCopyHex = useCallback(
    async (swatch: PaletteSwatch) => {
      const ok = await copyTextToClipboard(swatch.hex);
      if (ok) {
        setCopiedSwatchId(swatch.id);
        showToast(`Copied ${swatch.hex} (${swatch.name})`);
        window.setTimeout(() => {
          setCopiedSwatchId((current) =>
            current === swatch.id ? null : current
          );
        }, 1400);
      } else {
        setError('Clipboard access was blocked by your browser.');
      }
    },
    [showToast]
  );

  const handleCopyConfig = useCallback(async () => {
    if (swatches.length === 0) return;
    const code = generateTailwindExport(swatches, format, prefix);
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopiedConfig(true);
      showToast(
        format === 'v4'
          ? 'Copied Tailwind v4 @theme CSS'
          : 'Copied Tailwind v3 config.js'
      );
      window.setTimeout(() => setCopiedConfig(false), 1600);
    } else {
      setError('Clipboard access was blocked by your browser.');
    }
  }, [swatches, format, prefix, showToast]);

  const handleCopyAllHex = useCallback(async () => {
    if (swatches.length === 0) return;
    const list = swatches.map((s) => s.hex).join('\n');
    const ok = await copyTextToClipboard(list);
    if (ok) {
      setCopiedAllHex(true);
      showToast(`Copied all ${swatches.length} hex codes`);
      window.setTimeout(() => setCopiedAllHex(false), 1600);
    } else {
      setError('Clipboard access was blocked by your browser.');
    }
  }, [swatches, showToast]);

  const handleChangeRole = useCallback(
    (role: keyof RoleMapping, swatchId: string) => {
      setRoleMapping((prev) => ({...prev, [role]: swatchId}));
    },
    []
  );

  const handleAutoBalanceRoles = useCallback(() => {
    const balanced = buildInitialRoleMapping(swatches);
    setRoleMapping(balanced);
    setContrastPair({fg: balanced.ink, bg: balanced.background});
  }, [swatches]);

  const handleCycleRoles = useCallback(() => {
    if (swatches.length < 2) return;
    const ids = swatches.map((s) => s.id);
    const shiftId = (currentId: string) => {
      const idx = ids.indexOf(currentId);
      return ids[(idx + 1) % ids.length];
    };
    setRoleMapping((prev) => ({
      background: shiftId(prev.background),
      surface: shiftId(prev.surface),
      ink: shiftId(prev.ink),
      primary: shiftId(prev.primary),
      accent: shiftId(prev.accent),
    }));
  }, [swatches]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Choose image file"
      />

      <Header
        hasPhoto={Boolean(photo)}
        copiedConfig={copiedConfig}
        onUploadClick={triggerFileDialog}
        onCopyConfig={handleCopyConfig}
      />

      <main className="flex-1">
        {!photo ? (
          <UploadDropzone
            error={error}
            isProcessing={isProcessing}
            onFileSelected={loadPhotoFile}
            onTriggerFileDialog={triggerFileDialog}
          />
        ) : (
          <div className="mx-auto max-w-[1400px] px-6 py-8 lg:px-10 lg:py-10">
            {error && (
              <div
                role="alert"
                className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle
                    className="h-4 w-4 shrink-0 text-red-700"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="text-xs font-medium text-red-800 underline underline-offset-2 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Primary Studio Split: Photo + Draggable Pins (Left) & Swatches + Tailwind Export (Right) */}
            <section
              id="studio"
              aria-label="Photo color extraction studio"
              className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
            >
              <div className="lg:col-span-7">
                <PhotoCanvas
                  photo={photo}
                  swatches={swatches}
                  swatchCount={swatchCount}
                  hoveredSwatchId={hoveredSwatchId}
                  selectedSwatchId={selectedSwatchId}
                  onSwatchCountChange={handleSwatchCountChange}
                  onPinMove={handlePinMove}
                  onSelectSwatch={setSelectedSwatchId}
                  onHoverSwatch={setHoveredSwatchId}
                  onResetPins={handleResetPins}
                  onReplacePhotoClick={triggerFileDialog}
                  onFileDropped={loadPhotoFile}
                />
              </div>

              <div className="flex flex-col gap-6 lg:col-span-5">
                <SwatchList
                  swatches={swatches}
                  hoveredSwatchId={hoveredSwatchId}
                  selectedSwatchId={selectedSwatchId}
                  copiedSwatchId={copiedSwatchId}
                  onCopyHex={handleCopyHex}
                  onRenameSwatch={handleRenameSwatch}
                  onToggleLock={handleToggleLock}
                  onHoverSwatch={setHoveredSwatchId}
                  onSelectSwatch={setSelectedSwatchId}
                />

                <TailwindExportPanel
                  swatches={swatches}
                  format={format}
                  prefix={prefix}
                  copiedConfig={copiedConfig}
                  copiedAllHex={copiedAllHex}
                  onFormatChange={setFormat}
                  onPrefixChange={setPrefix}
                  onCopyConfig={handleCopyConfig}
                  onCopyAllHex={handleCopyAllHex}
                />
              </div>
            </section>

            {/* Secondary Workbench: Live UI Preview & WCAG Contrast Checker */}
            <div className="mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <LiveUiPreview
                  swatches={swatches}
                  roleMapping={roleMapping}
                  onChangeRole={handleChangeRole}
                  onAutoBalanceRoles={handleAutoBalanceRoles}
                  onCycleRoles={handleCycleRoles}
                />
              </div>

              <div className="lg:col-span-6">
                <ContrastChecker
                  swatches={swatches}
                  fgSwatchId={contrastPair.fg}
                  bgSwatchId={contrastPair.bg}
                  onSelectPair={(fg, bg) => setContrastPair({fg, bg})}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-slate-500 lg:px-10">
          <span>ChromaTail · Local browser color extraction for Tailwind CSS</span>
          <button
            type="button"
            onClick={triggerFileDialog}
            className="font-medium text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer"
          >
            {photo ? 'Upload a different photo' : 'Choose a photo'}
          </button>
        </div>
      </footer>

      {/* Live Clipboard Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
