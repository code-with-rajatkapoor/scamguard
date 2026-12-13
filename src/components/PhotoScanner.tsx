import { useCallback, useRef, useState } from 'react';
import { Camera, Loader2, Upload, X } from 'lucide-react';
import { t, type LangCode } from '@/lib/i18n';
import { cleanOcrText, isOversizedPhoto, isPhotoFile, ocrLanguageFor } from '@/lib/photoScan';

interface PhotoScannerProps {
  lang: LangCode;
  /** Words read from the photo, cleaned and ready to check in the main box. */
  onText: (text: string) => void;
}

type PhotoError = 'notphoto' | 'large' | 'notext' | 'failed';

export default function PhotoScanner({ lang, onText }: PhotoScannerProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<PhotoError | null>(null);
  const [foundText, setFoundText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      setError(null);
      setFoundText('');

      if (isOversizedPhoto(file)) {
        setError('large');
        return;
      }
      if (!isPhotoFile(file)) {
        setError('notphoto');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setPreview(reader.result);
      };
      reader.readAsDataURL(file);

      setReading(true);
      let worker: { recognize: (image: File) => Promise<{ data: { text: string } }>; terminate: () => Promise<unknown> } | null =
        null;
      try {
        const { createWorker } = await import('tesseract.js');
        worker = await createWorker(ocrLanguageFor(lang));
        const {
          data: { text },
        } = await worker.recognize(file);
        const cleaned = cleanOcrText(text);
        if (!cleaned) {
          setError('notext');
          return;
        }
        setFoundText(cleaned);
      } catch {
        setError('failed');
      } finally {
        setReading(false);
        if (worker) {
          try {
            await worker.terminate();
          } catch {
            // The reader is already closed.
          }
        }
      }
    },
    [lang]
  );

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void processFile(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void processFile(file);
  };

  const clear = () => {
    setPreview(null);
    setFoundText('');
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const errorText =
    error === 'notphoto'
      ? t(lang, 'photo_read_error')
      : error === 'large'
        ? t(lang, 'photo_too_large')
        : error === 'notext'
          ? t(lang, 'photo_no_text')
          : error === 'failed'
            ? t(lang, 'photo_failed')
            : null;

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 backdrop-blur-sm sm:p-5">
      <div className="flex items-center gap-2">
        <Camera className="h-5 w-5 text-teal-400" aria-hidden />
        <h3 className="text-sm font-semibold text-white">{t(lang, 'photo_heading')}</h3>
      </div>
      <p className="mt-1 text-xs text-slate-500">{t(lang, 'photo_hint')}</p>

      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleInput} />

      <div
        className={`mt-3 rounded-xl border-2 border-dashed p-4 text-center transition-all ${
          isDragging ? 'border-teal-500 bg-teal-500/5' : 'border-slate-700/60 bg-slate-800/30'
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {preview ? (
          <div className="flex items-center gap-3 text-left">
            <img src={preview} alt="" className="h-16 w-16 shrink-0 rounded-lg border border-slate-600 object-cover" />
            <div className="min-w-0 flex-1">
              {reading ? (
                <p className="flex items-center gap-2 text-sm text-slate-300" aria-live="polite">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                  {t(lang, 'photo_reading')}
                </p>
              ) : (
                <p className="truncate text-sm text-slate-300">{t(lang, 'photo_found_text')}</p>
              )}
            </div>
            <button
              type="button"
              onClick={clear}
              className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
              aria-label={t(lang, 'photo_found_text')}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : (
          <>
            <Upload className="mx-auto h-6 w-6 text-slate-400" aria-hidden />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={reading}
              className="mt-2 rounded-xl bg-teal-500/15 px-4 py-2 text-sm font-medium text-teal-300 transition-colors hover:bg-teal-500/25 disabled:opacity-50"
            >
              {t(lang, 'photo_button')}
            </button>
          </>
        )}
      </div>

      <p className="mt-2 text-xs text-slate-600">{t(lang, 'photo_note')}</p>

      {errorText && (
        <p role="alert" className="mt-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
          {errorText}
        </p>
      )}

      {foundText && !reading && (
        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <p className="text-xs font-semibold tracking-wide text-slate-500">{t(lang, 'photo_found_text')}</p>
          <p className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words text-sm text-slate-300">{foundText}</p>
          <button
            type="button"
            onClick={() => onText(foundText)}
            className="mt-3 rounded-xl bg-indigo-500/15 px-4 py-2 text-sm font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
          >
            {t(lang, 'photo_check_words')}
          </button>
        </div>
      )}
    </div>
  );
}
