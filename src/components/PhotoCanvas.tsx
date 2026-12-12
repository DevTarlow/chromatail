import {
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {RotateCcw, Upload} from 'lucide-react';
import type {PaletteSwatch, PhotoAsset} from '../types/palette';
import {clamp, getReadableTextColor} from '../utils/colorEngine';

interface PhotoCanvasProps {
  photo: PhotoAsset;
  swatches: PaletteSwatch[];
  swatchCount: number;
  hoveredSwatchId: string | null;
  selectedSwatchId: string | null;
  onSwatchCountChange: (count: number) => void;
  onPinMove: (swatchId: string, normX: number, normY: number) => void;
  onSelectSwatch: (swatchId: string) => void;
  onHoverSwatch: (swatchId: string | null) => void;
  onResetPins: () => void;
  onReplacePhotoClick: () => void;
  onFileDropped: (file: File) => void;
}

const SWATCH_COUNTS = [5, 6, 7, 8] as const;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PhotoCanvas({
  photo,
  swatches,
  swatchCount,
  hoveredSwatchId,
  selectedSwatchId,
  onSwatchCountChange,
  onPinMove,
  onSelectSwatch,
  onHoverSwatch,
  onResetPins,
  onReplacePhotoClick,
  onFileDropped,
}: PhotoCanvasProps) {
  const imageBoxRef = useRef<HTMLDivElement | null>(null);
  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const [isFileDragging, setIsFileDragging] = useState(false);

  const updatePinFromPointer = (
    swatchId: string,
    clientX: number,
    clientY: number
  ) => {
    const box = imageBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const normX = clamp((clientX - rect.left) / rect.width, 0.005, 0.995);
    const normY = clamp((clientY - rect.top) / rect.height, 0.005, 0.995);
    onPinMove(swatchId, normX, normY);
  };

  const handlePinPointerDown = (
    event: PointerEvent<HTMLButtonElement>,
    swatchId: string
  ) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingPinId(swatchId);
    onSelectSwatch(swatchId);
    updatePinFromPointer(swatchId, event.clientX, event.clientY);
  };

  const handlePinPointerMove = (
    event: PointerEvent<HTMLButtonElement>,
    swatchId: string
  ) => {
    if (draggingPinId !== swatchId) return;
    event.preventDefault();
    updatePinFromPointer(swatchId, event.clientX, event.clientY);
  };

  const handlePinPointerUp = (
    event: PointerEvent<HTMLButtonElement>,
    swatchId: string
  ) => {
    if (draggingPinId !== swatchId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDraggingPinId(null);
  };

  const handlePinKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    swatch: PaletteSwatch
  ) => {
    const step = event.shiftKey ? 0.04 : 0.01;
    let dx = 0;
    let dy = 0;
    if (event.key === 'ArrowLeft') dx = -step;
    if (event.key === 'ArrowRight') dx = step;
    if (event.key === 'ArrowUp') dy = -step;
    if (event.key === 'ArrowDown') dy = step;
    if (dx === 0 && dy === 0) return;

    event.preventDefault();
    onPinMove(
      swatch.id,
      clamp(swatch.x + dx, 0.005, 0.995),
      clamp(swatch.y + dy, 0.005, 0.995)
    );
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setIsFileDragging(true);
  };

  const handleDragLeave = () => {
    setIsFileDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.files?.length) return;
    event.preventDefault();
    setIsFileDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      onFileDropped(file);
    }
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white">
      {/* Studio Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Source Photograph
          </h2>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            Drag any numbered pin to sample a new color region
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Number of extracted colors"
            className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-1"
          >
            {SWATCH_COUNTS.map((count) => {
              const active = swatchCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onSwatchCountChange(count)}
                  aria-pressed={active}
                  className={`min-w-[32px] rounded-md px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Proofing Canvas Viewport */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex flex-1 items-center justify-center overflow-hidden bg-slate-50 p-5 sm:p-6 transition-colors ${
          isFileDragging ? 'bg-slate-100 ring-2 ring-inset ring-slate-900' : ''
        }`}
      >
        {/* Tightly fitted wrapper around the image so normalized [0..1] pin coordinates align pixel-perfectly */}
        <div
          ref={imageBoxRef}
          className="relative inline-block max-h-[540px] max-w-full select-none leading-none"
        >
          <img
            src={photo.url}
            alt={`Uploaded photograph: ${photo.name}`}
            referrerPolicy="no-referrer"
            draggable={false}
            className="block max-h-[540px] max-w-full rounded-lg border border-slate-200/80 object-contain"
          />

          {/* Draggable Sample Pins */}
          {swatches.map((swatch, index) => {
            const isDragging = draggingPinId === swatch.id;
            const isHighlighted =
              hoveredSwatchId === swatch.id || selectedSwatchId === swatch.id;
            const textColor = getReadableTextColor(swatch.hex);

            return (
              <button
                key={swatch.id}
                type="button"
                aria-label={`Color sample pin ${index + 1}: ${swatch.name} ${swatch.hex}. Drag or use arrow keys to resample.`}
                onPointerDown={(e) => handlePinPointerDown(e, swatch.id)}
                onPointerMove={(e) => handlePinPointerMove(e, swatch.id)}
                onPointerUp={(e) => handlePinPointerUp(e, swatch.id)}
                onPointerCancel={(e) => handlePinPointerUp(e, swatch.id)}
                onMouseEnter={() => onHoverSwatch(swatch.id)}
                onMouseLeave={() => onHoverSwatch(null)}
                onKeyDown={(e) => handlePinKeyDown(e, swatch)}
                style={{
                  left: `${swatch.x * 100}%`,
                  top: `${swatch.y * 100}%`,
                  backgroundColor: swatch.hex,
                  color: textColor,
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-white shadow-[0_2px_8px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/30 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDragging
                    ? 'z-30 h-10 w-10 scale-115 cursor-grabbing ring-2 ring-slate-900'
                    : isHighlighted
                      ? 'z-20 h-9 w-9 scale-110 cursor-grab ring-2 ring-slate-900'
                      : 'z-10 h-8 w-8 cursor-grab hover:scale-110'
                }`}
              >
                <span className="flex h-full w-full items-center justify-center font-mono text-[11px] font-semibold tabular-nums">
                  {index + 1}
                </span>

                {/* Live Loupe Readout While Dragging */}
                {isDragging && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-1/2 mb-3 flex -translate-x-1/2 items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 shadow-md whitespace-nowrap"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-sm border border-slate-900/15"
                      style={{backgroundColor: swatch.hex}}
                    />
                    <span className="font-mono tabular-nums">{swatch.hex}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {isFileDragging && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-white/85 backdrop-blur-[2px]">
            <p className="font-display text-base font-semibold text-slate-900">
              Drop image to replace photo
            </p>
          </div>
        )}
      </div>

      {/* Unboxed File Metadata & Secondary Actions Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 px-5 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="max-w-[200px] truncate font-medium text-slate-700">
            {photo.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {photo.width}×{photo.height}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {formatFileSize(photo.fileSize)}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetPins}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Pins</span>
          </button>

          <button
            type="button"
            onClick={onReplacePhotoClick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replace Photo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
