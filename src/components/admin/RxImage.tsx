import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import type { Prescription } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

/** Prescription image with a fullscreen viewer and zoom. */
export function RxImage({ rx }: { rx: Prescription }) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  return (
    <>
      <button type="button" onClick={() => { setZoom(1); setOpen(true); }} className="group relative block w-full overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200" aria-label="Open prescription fullscreen">
        <img src={rx.imageDataUrl} alt={`Prescription ${rx.fileName}`} className="mx-auto max-h-96 object-contain" />
        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-lg bg-upsa-blue-900/80 px-2 py-1 text-xs font-semibold text-white">
          <Maximize2 className="h-3.5 w-3.5" aria-hidden /> Fullscreen
        </span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="full"
        title={rx.fileName}
        footer={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label="Zoom out"><ZoomOut className="h-4 w-4" /></Button>
            <span className="w-14 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
            <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.min(4, z + 0.25))} aria-label="Zoom in"><ZoomIn className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" onClick={() => setZoom(1)}>Reset</Button>
          </div>
        }
      >
        <div className="h-full overflow-auto bg-slate-100">
          <img src={rx.imageDataUrl} alt={`Prescription ${rx.fileName}, zoomed`} style={{ width: `${zoom * 100}%`, maxWidth: 'none' }} className="mx-auto block" />
        </div>
      </Modal>
    </>
  );
}
