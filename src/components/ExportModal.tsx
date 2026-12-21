import React from 'react';
import { Download, Image as ImageIcon, Link2, MessageCircle, X } from 'lucide-react';
import type { TwibbonProject } from '../types';
import { getCanvasDimensions } from '../utils/geometry';

interface ExportModalProps {
  open: boolean;
  project: TwibbonProject;
  exportUrl: string | null;
  onClose: () => void;
  onDownload: () => void;
  onOpenShareModal: () => void;
  onQuickWhatsApp: () => void;
  onShareStatusWithPhoto: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  exportUrl,
  onClose,
  onDownload,
  onOpenShareModal,
  onQuickWhatsApp,
  onShareStatusWithPhoto,
}) => {
  if (!open) return null;

  const { width, height } = getCanvasDimensions(project.aspectRatio);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unduh Gambar BingkaiCeria"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2f2738]/45 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl bg-paper shadow-[0_8px_0_rgba(47,39,56,0.16)] border-2 border-wheat overflow-hidden flex flex-col animate-sheet-up">
        <div className="flex items-center justify-center relative px-5 py-4 border-b border-linen">
          <div className="text-center">
            <h2 className="font-display text-lg font-bold text-ink">
              Unduh Gambar
            </h2>
            <p className="text-xs text-ink-soft mt-0.5 tabular-nums">
              {project.aspectRatio}
              <span aria-hidden="true"> · </span>
              {width} × {height} px
              <span aria-hidden="true"> · </span>
              Format PNG
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog unduh gambar"
            onClick={onClose}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-ink-soft hover:bg-sand transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 bg-sand/70 flex items-center justify-center max-h-[48vh]">
          {exportUrl ? (
            <img
              src={exportUrl}
              alt="Hasil akhir bingkai foto siap diunduh dalam format PNG"
              className="max-h-[42vh] w-auto rounded-2xl shadow-md border border-wheat bg-paper"
            />
          ) : (
            <div className="py-12 text-sm text-ink-soft">Menyiapkan gambar...</div>
          )}
        </div>

        <div className="p-5 flex flex-col gap-2.5 bg-paper">
          <button
            type="button"
            onClick={onDownload}
            className="w-full min-h-[48px] px-5 rounded-xl bg-sage-600 text-paper font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-sage-700 active:scale-[0.99] transition"
          >
            <Download className="w-4 h-4" />
            Unduh Gambar (.PNG)
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onQuickWhatsApp}
              className="min-h-[44px] px-3 rounded-xl bg-leaf-600 text-paper font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-leaf-700 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              Share WhatsApp
            </button>
            <button
              type="button"
              onClick={onShareStatusWithPhoto}
              className="min-h-[44px] px-3 rounded-xl border border-leaf-200 bg-leaf-50 text-leaf-700 font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-leaf-200/40 transition-colors"
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              WA Status / Foto
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShareModal();
            }}
            className="w-full min-h-[42px] px-4 rounded-xl border border-sage-200 bg-sage-50 text-sage-700 font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-sage-100 transition-colors"
          >
            <Link2 className="w-4 h-4" />
            Buat / Salin Link Unik Privat
          </button>
        </div>
      </div>
    </div>
  );
};
