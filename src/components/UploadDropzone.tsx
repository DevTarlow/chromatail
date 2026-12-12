import {useState, type DragEvent} from 'react';
import {AlertCircle, ImagePlus, Upload} from 'lucide-react';

interface UploadDropzoneProps {
  error: string | null;
  isProcessing: boolean;
  onFileSelected: (file: File) => void;
  onTriggerFileDialog: () => void;
}

export function UploadDropzone({
  error,
  isProcessing,
  onFileSelected,
  onTriggerFileDialog,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <section
      id="studio"
      className="mx-auto max-w-[1120px] px-6 pt-12 pb-20 lg:px-10 lg:pt-16"
    >
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Turn any photograph into a Tailwind CSS palette
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          Drop an image to extract 5 to 8 dominant hex colors, fine-tune exact
          regions with draggable pins, verify WCAG contrast, and copy directly
          into Tailwind v4 or v3.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={onTriggerFileDialog}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTriggerFileDialog();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Upload a photo to extract a Tailwind color palette"
        className={`mt-8 flex min-h-[340px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 ${
          isDragging
            ? 'border-slate-900 bg-slate-100/90'
            : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50'
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-800">
          <ImagePlus className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2 className="mt-5 font-display text-xl font-semibold text-slate-900">
          {isProcessing
            ? 'Analyzing photograph colors…'
            : isDragging
              ? 'Release to extract palette'
              : 'Drop a photo here, or browse your device'}
        </h2>

        <p className="mt-2 max-w-md text-sm text-slate-600">
          You can also paste an image directly from your clipboard with{' '}
          <span className="font-mono text-xs font-medium text-slate-800">
            Ctrl+V
          </span>{' '}
          or{' '}
          <span className="font-mono text-xs font-medium text-slate-800">
            Cmd+V
          </span>
          .
        </p>

        <div className="mt-6">
          <span className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Choose Photo</span>
          </span>
        </div>

        <p className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
          <span>PNG, JPG, WebP, AVIF</span>
          <span aria-hidden="true">·</span>
          <span>5–8 dominant hex codes</span>
          <span aria-hidden="true">·</span>
          <span>Processed locally in your browser</span>
        </p>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 md:grid-cols-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            01. Perceptual extraction &amp; pins
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Clusters pixels in CIELAB color space so subtle accents survive, then
            places draggable pins directly over the photo for exact refinement.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            02. Live UI preview &amp; contrast
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Test your extracted tones on an interactive interface card and check
            exact WCAG AA and AAA contrast ratios before writing a single class.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            03. One-click Tailwind export
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Copy individual hex codes from any swatch or switch between Tailwind
            v4 <span className="font-mono text-xs text-slate-800">@theme</span>{' '}
            variables and v3{' '}
            <span className="font-mono text-xs text-slate-800">
              tailwind.config.js
            </span>{' '}
            in a single click.
          </p>
        </div>
      </div>
    </section>
  );
}
