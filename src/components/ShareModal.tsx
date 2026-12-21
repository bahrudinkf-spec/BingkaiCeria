import React, { useEffect, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import type { TwibbonProject } from '../types';
import {
  buildDefaultInvitation,
  buildWhatsAppUrl,
  formatWhatsAppText,
  INVITATION_PRESETS,
} from '../utils/shareUtils';

export interface SharePanelContentProps {
  project: TwibbonProject;
  currentShareUrl: string | null;
  isDirtySinceShare: boolean;
  publishing: boolean;
  onPublishOnline: (options: { shareMessage: string; includePhoto: boolean }) => Promise<string | null>;
  onShareImageWithLink: (options: {
    shareUrl: string;
    invitation: string;
    mode: 'status' | 'photo';
  }) => Promise<void>;
  onCopyText: (text: string, label: string) => Promise<void>;
  compact?: boolean;
}

/**
 * Reusable link-only share & WhatsApp panel used both inside the desktop modal
 * and inline on the mobile final step page.
 */
export const SharePanelContent: React.FC<SharePanelContentProps> = ({
  project,
  currentShareUrl,
  isDirtySinceShare,
  publishing,
  onPublishOnline,
  onShareImageWithLink,
  onCopyText,
  compact = false,
}) => {
  const [invitation, setInvitation] = useState(() =>
    buildDefaultInvitation(project.title, project.templateId)
  );
  const [includePhoto, setIncludePhoto] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);

  useEffect(() => {
    setInvitation(buildDefaultInvitation(project.title, project.templateId));
  }, [project.title, project.templateId]);

  const ensurePublishedUrl = async (): Promise<string | null> => {
    if (currentShareUrl && !isDirtySinceShare) return currentShareUrl;
    return onPublishOnline({ shareMessage: invitation, includePhoto });
  };

  const handlePublishClick = async () => {
    await onPublishOnline({ shareMessage: invitation, includePhoto });
  };

  const handleCopyLink = async () => {
    const url = await ensurePublishedUrl();
    if (!url) return;
    await onCopyText(url, 'Link privat berhasil disalin!');
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleWhatsAppChat = async () => {
    const url = await ensurePublishedUrl();
    if (!url) return;
    const msg = formatWhatsAppText(project.title, invitation, url);
    window.open(buildWhatsAppUrl(msg), '_blank', 'noopener,noreferrer');
  };

  const handleCopyCaption = async () => {
    const url = await ensurePublishedUrl();
    if (!url) return;
    const msg = formatWhatsAppText(project.title, invitation, url);
    await onCopyText(msg, 'Teks ajakan + link disalin!');
    setCopiedWa(true);
    window.setTimeout(() => setCopiedWa(false), 2000);
  };

  const handleWaStatusOrPhoto = async () => {
    setSharingImage(true);
    try {
      const url = await ensurePublishedUrl();
      if (!url) return;
      await onShareImageWithLink({ shareUrl: url, invitation, mode: 'status' });
    } finally {
      setSharingImage(false);
    }
  };

  const waPreview = formatWhatsAppText(
    project.title,
    invitation,
    currentShareUrl || 'https://bingkaiceria/.../?t=link-privat'
  );

  return (
    <div className={`flex flex-col ${compact ? 'gap-3.5' : 'gap-4'}`}>
      {/* Private Link-Only Card */}
      <div className="rounded-2xl border border-sage-200 bg-sage-50 p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sage-700">
            <Link2 className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold">
              {currentShareUrl && !isDirtySinceShare
                ? 'Link Unik Aktif & Siap Dibagikan'
                : currentShareUrl && isDirtySinceShare
                ? 'Ada perubahan baru — buat link terbaru'
                : 'Simpan jadi Link Unik Privat'}
            </span>
          </div>
          <span className="text-[11px] font-bold text-sage-700 bg-paper px-2 py-0.5 rounded-full border border-sage-200 inline-flex items-center gap-1 shrink-0">
            <Lock className="w-3 h-3" />
            Link Privat
          </span>
        </div>

        <p className="text-xs text-sage-700/90 leading-relaxed">
          Tidak tampil di daftar umum. Hanya orang yang menerima link unik ini yang dapat membuka dan memakai bingkai buatanmu (tanpa login).
        </p>

        {currentShareUrl && (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              readOnly
              value={currentShareUrl}
              aria-label="Link unik template BingkaiCeria"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-paper border border-sage-200 text-xs font-semibold text-ink focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              disabled={publishing}
              className="min-h-[40px] px-3 rounded-xl bg-sage-600 text-paper text-xs font-bold inline-flex items-center gap-1.5 hover:bg-sage-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Disalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Salin
                </>
              )}
            </button>
          </div>
        )}

        {project.photoUrl && (
          <label className="flex items-center gap-2.5 pt-0.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includePhoto}
              onChange={(e) => setIncludePhoto(e.target.checked)}
              className="w-4 h-4 rounded border-sage-200 accent-sage-600"
            />
            <span className="text-xs font-semibold text-ink">
              Sertakan foto yang sedang dipasang di link ini
            </span>
          </label>
        )}

        <button
          type="button"
          onClick={handlePublishClick}
          disabled={publishing}
          className="w-full min-h-[42px] px-4 rounded-xl bg-sage-700 text-paper text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-sage-600 disabled:opacity-60 transition-colors"
        >
          {publishing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Membuat link privat...
            </>
          ) : (
            <>
              <CloudUpload className="w-4 h-4" />
              {currentShareUrl ? 'Simpan Sebagai Link Baru' : 'Buat Link Unik Sekarang'}
            </>
          )}
        </button>
      </div>

      {/* Invitation Copy */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor={compact ? 'share-invitation-mobile' : 'share-invitation-input'}
            className="text-xs font-bold text-ink flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-apricot-600" />
            Kata-Kata Ajakan
          </label>
          <button
            type="button"
            onClick={handleCopyCaption}
            disabled={publishing}
            className="text-[11px] font-bold text-sage-700 hover:text-sage-600 inline-flex items-center gap-1"
          >
            {copiedWa ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedWa ? 'Tersalin!' : 'Salin Teks + Link'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {INVITATION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setInvitation(preset.text(project.title || 'Kegiatan Ceria'))}
              className="min-h-[30px] px-2.5 rounded-lg bg-sand hover:bg-apricot-50 hover:text-apricot-700 text-[11px] font-bold text-ink-soft transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <textarea
          id={compact ? 'share-invitation-mobile' : 'share-invitation-input'}
          rows={3}
          maxLength={280}
          value={invitation}
          onChange={(e) => setInvitation(e.target.value)}
          placeholder="Tulis ajakan hangat untuk teman atau wali murid..."
          className="w-full rounded-xl border border-wheat bg-cream-bg px-3.5 py-2.5 text-xs font-medium text-ink leading-relaxed focus:outline-none focus:bg-paper focus:border-sage-500 resize-none"
        />
        <p className="text-[11px] text-ink-muted">
          Pratinjau pesan: <span className="text-ink-soft font-medium">{waPreview.slice(0, 88)}...</span>
        </p>
      </div>

      {/* WhatsApp & WA Status Direct Actions */}
      <div className="flex flex-col gap-2 pt-0.5">
        <button
          type="button"
          onClick={handleWhatsAppChat}
          disabled={publishing}
          className="w-full min-h-[46px] px-4 rounded-xl bg-leaf-600 text-paper text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-leaf-700 disabled:opacity-60 active:scale-[0.99] transition"
        >
          <MessageCircle className="w-4 h-4" />
          Bagikan ke WhatsApp (Teks + Link)
        </button>

        <button
          type="button"
          onClick={handleWaStatusOrPhoto}
          disabled={publishing || sharingImage}
          className="w-full min-h-[44px] px-4 rounded-xl border border-leaf-200 bg-leaf-50 text-leaf-700 text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-leaf-200/40 disabled:opacity-60 active:scale-[0.99] transition"
        >
          {sharingImage ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Menyiapkan gambar &amp; link...
            </>
          ) : (
            <>
              <ImageIcon className="w-4 h-4" />
              Share WA Status / Foto + Link Template
            </>
          )}
        </button>

        <p className="text-[11px] text-ink-muted text-center leading-relaxed">
          Di HP, tombol <strong>WA Status / Foto</strong> langsung membuka bagikan foto PNG + link &amp; ajakan. Di laptop, gambar akan terunduh dan teks otomatis tersalin.
        </p>
      </div>
    </div>
  );
};

interface ShareModalProps {
  open: boolean;
  project: TwibbonProject;
  currentShareUrl: string | null;
  isDirtySinceShare: boolean;
  publishing: boolean;
  onClose: () => void;
  onPublishOnline: (options: { shareMessage: string; includePhoto: boolean }) => Promise<string | null>;
  onShareImageWithLink: (options: {
    shareUrl: string;
    invitation: string;
    mode: 'status' | 'photo';
  }) => Promise<void>;
  onCopyText: (text: string, label: string) => Promise<void>;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  onClose,
  ...rest
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bagikan Link Privat BingkaiCeria"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2f2738]/45 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg max-h-[90vh] rounded-3xl bg-paper shadow-[0_8px_0_rgba(47,39,56,0.16)] border-2 border-wheat overflow-hidden flex flex-col animate-sheet-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-linen">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Bagikan Link Privat
            </h2>
            <p className="text-xs text-ink-soft mt-0.5">
              Hanya pemilik link yang bisa membuka · Tanpa login
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog bagikan"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-ink-soft hover:bg-sand transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll flex-1">
          <SharePanelContent {...rest} />
        </div>
      </div>
    </div>
  );
};
