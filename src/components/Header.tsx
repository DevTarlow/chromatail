import {Check, Copy, Upload} from 'lucide-react';

interface HeaderProps {
  hasPhoto: boolean;
  copiedConfig: boolean;
  onUploadClick: () => void;
  onCopyConfig: () => void;
}

export function Header({
  hasPhoto,
  copiedConfig,
  onUploadClick,
  onCopyConfig,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-6 lg:px-10">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          ChromaTail
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#studio"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Studio
          </a>
          <a
            href="#export"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Tailwind Export
          </a>
          <a
            href="#preview"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            UI Preview
          </a>
          <a
            href="#contrast"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Contrast
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {hasPhoto ? (
            <button
              type="button"
              onClick={onCopyConfig}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedConfig ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied Config</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Tailwind</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onUploadClick}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload Photo</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
