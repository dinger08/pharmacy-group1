import { FileImage, RefreshCw, Upload } from 'lucide-react';
import { useId, useRef, useState, type ChangeEvent } from 'react';
import type { Prescription } from '../../types';
import { compressImage, MAX_IMAGE_BYTES } from '../../lib/image';
import { Button } from '../ui/Button';
import { Input, Textarea } from '../ui/Input';
import { Spinner } from '../ui/misc';

interface Props {
  value?: Prescription;
  onChange: (p: Prescription | undefined) => void;
  /** Show the doctor name / notes fields (default true). */
  withDetails?: boolean;
}

/** Prescription photo upload: compresses client-side, shows a preview, optional doctor name + notes. */
export function RxUploadStep({ value, onChange, withDetails = true }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kb, setKb] = useState<number | null>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const { dataUrl, bytes } = await compressImage(file);
      setKb(Math.round(bytes / 1024));
      onChange({ imageDataUrl: dataUrl, fileName: file.name, uploadedAt: new Date().toISOString(), doctorName: value?.doctorName, notes: value?.notes });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={id} className="block text-sm font-medium">
          Prescription photo <span className="text-rx-red" aria-hidden>*</span>
        </label>
        <p className="text-xs text-muted">
          JPG or PNG. Photograph a PDF prescription first. Images are resized to 1200 px and must be under {Math.round(MAX_IMAGE_BYTES / 1024 / 1024 * 10) / 10} MB after
          compression.
        </p>
        <input ref={inputRef} id={id} type="file" accept="image/*" className="sr-only" onChange={onFile} aria-describedby={error ? `${id}-err` : undefined} />
        {!value ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="mt-2 flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-upsa-blue-700/40 bg-upsa-blue-100/50 px-4 py-10 text-upsa-blue-900 hover:border-upsa-blue-700 hover:bg-upsa-blue-100"
          >
            {busy ? <Spinner label="Compressing image" /> : <Upload className="h-8 w-8" aria-hidden />}
            <span className="font-semibold">{busy ? 'Compressing…' : 'Choose a photo of your prescription'}</span>
            <span className="text-xs text-muted">Tap to take a photo or pick a file</span>
          </button>
        ) : (
          <div className="mt-2 flex flex-wrap items-start gap-4 rounded-xl bg-white p-3 ring-1 ring-slate-200">
            <img src={value.imageDataUrl} alt="Uploaded prescription preview" className="h-40 w-32 rounded-lg object-cover ring-1 ring-slate-200" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="flex items-center gap-2 font-medium">
                <FileImage className="h-4 w-4 text-upsa-blue-700" aria-hidden />
                <span className="truncate">{value.fileName}</span>
              </p>
              {kb !== null && <p className="text-xs text-muted">Compressed to {kb} KB</p>}
              <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
                <RefreshCw className="h-4 w-4" aria-hidden /> Replace photo
              </Button>
            </div>
          </div>
        )}
        {error && (
          <p id={`${id}-err`} className="mt-2 text-sm font-medium text-rx-red" role="alert">
            {error}
          </p>
        )}
      </div>

      {withDetails && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Doctor's name (optional)"
            value={value?.doctorName ?? ''}
            disabled={!value}
            onChange={(e) => value && onChange({ ...value, doctorName: e.target.value || undefined })}
          />
          <Textarea
            label="Notes for the pharmacist (optional)"
            value={value?.notes ?? ''}
            disabled={!value}
            rows={2}
            onChange={(e) => value && onChange({ ...value, notes: e.target.value || undefined })}
          />
        </div>
      )}
    </div>
  );
}
