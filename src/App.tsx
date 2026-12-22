import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Frame,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Lock,
  Maximize2,
  MessageCircle,
  Minimize2,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AspectRatio,
  CustomFrameConfig,
  PhotoFilter,
  PhotoShape,
  PhotoTransform,
  StickerItem,
  TextSlot,
  TwibbonProject,
} from './types';
import {
  createDefaultProject,
  getAdaptiveLayoutForRatio,
  getTemplateById,
} from './data/templates';
import { readAndCompressImage } from './utils/storage';
import {
  clearFrameCache,
  exportProjectToDataUrl,
} from './utils/canvasRenderer';
import { getCanvasDimensions } from './utils/geometry';
import {
  buildDefaultInvitation,
  buildTemplateShareUrl,
  buildWhatsAppUrl,
  formatWhatsAppText,
  getShareIdFromSearch,
} from './utils/shareUtils';
import {
  type DesignSubTab,
  getAllowedSteps,
  resolvePhotoModeForFrame,
  resolveSheetSnapAfterDrag,
  type StudioStepId,
} from './utils/flowRules';
import {
  canRedo,
  canUndo,
  createHistory,
  type HistoryState,
  pushHistory,
  redoHistory,
  shouldCoalesceHistory,
  undoHistory,
} from './utils/history';
import { testConnection } from './firebase';
import {
  fetchSharedTemplateById,
  publishSharedTemplate,
} from './services/onlineTemplates';
import { CanvasStage } from './components/CanvasStage';
import { EditorPanel } from './components/EditorPanel';
import { CameraModal } from './components/CameraModal';
import { ExportModal } from './components/ExportModal';
import { ShareModal, SharePanelContent } from './components/ShareModal';

type SheetSize = 'collapsed' | 'medium' | 'large';

const FilledSmileIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  const maskId = React.useId();
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <mask id={maskId}>
        <rect x="0" y="0" width="24" height="24" fill="white" />
        <circle cx="9" cy="10" r="1.55" fill="black" />
        <circle cx="15" cy="10" r="1.55" fill="black" />
        <path
          d="M8 14.1C8.95 16.05 10.4 17 12 17C13.6 17 15.05 16.05 16 14.1"
          stroke="black"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </mask>
      <circle cx="12" cy="12" r="10.2" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  );
};

const STEP_META: Record<
  StudioStepId,
  {
    shortLabel: string;
    title: string;
    viewerTitle?: string;
    subtitle: string;
    viewerSubtitle?: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  desain: {
    shortLabel: 'Desain',
    title: 'Pilih Desain & Rasio',
    subtitle: 'Pilih Template atau unggah Frame Custom PNG, lalu tentukan ukuran rasio.',
    icon: LayoutGrid,
  },
  foto: {
    shortLabel: 'Foto',
    title: 'Tambah & Atur Foto',
    viewerTitle: 'Masukkan Fotomu',
    subtitle: 'Pilih dari galeri atau jepret kamera, lalu geser & cubit langsung di kanvas.',
    viewerSubtitle: 'Teks dan stiker sudah dikunci pembuat. Kamu cukup pasang & atur fotomu saja.',
    icon: ImageIcon,
  },
  teks: {
    shortLabel: 'Teks',
    title: 'Teks & Art-Word',
    subtitle: 'Atur tulisan, gaya Art-Word, lengkungan, putaran, dan warna.',
    icon: Type,
  },
  stiker: {
    shortLabel: 'Stiker',
    title: 'Hias Stiker Lucu',
    subtitle: 'Ketuk stiker untuk menambahkan, lalu geser & atur ukurannya.',
    icon: FilledSmileIcon,
  },
  selesai: {
    shortLabel: 'Unduh',
    title: 'Unduh & Bagikan',
    viewerTitle: 'Simpan & Bagikan Fotomu',
    subtitle: 'Unduh hasil PNG atau bagikan link privat ke WhatsApp.',
    viewerSubtitle: 'Unduh fotomu dalam format PNG atau bagikan bersama link bingkai ini.',
    icon: Download,
  },
};

interface ViewerShareCardProps {
  project: TwibbonProject;
  shareUrl: string;
  onDownloadPng: () => void;
  onShareImageWithLink: (options: {
    shareUrl: string;
    invitation: string;
    mode: 'status' | 'photo';
  }) => Promise<void>;
  onCopyText: (text: string, label: string) => Promise<void>;
  onStartOwn: () => void;
  previewUrl?: string | null;
  compact?: boolean;
}

const ViewerShareCard: React.FC<ViewerShareCardProps> = ({
  project,
  shareUrl,
  onDownloadPng,
  onShareImageWithLink,
  onCopyText,
  onStartOwn,
  previewUrl,
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const invitation = buildDefaultInvitation(project.title, project.templateId);
  const { width: exportW, height: exportH } = getCanvasDimensions(project.aspectRatio);

  const handleCopy = async () => {
    const msg = formatWhatsAppText(project.title, invitation, shareUrl);
    await onCopyText(msg, 'Ajakan + link bingkai berhasil disalin!');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    const msg = formatWhatsAppText(project.title, invitation, shareUrl);
    window.open(buildWhatsAppUrl(msg), '_blank', 'noopener,noreferrer');
  };

  const handleStatus = async () => {
    setSharingImage(true);
    try {
      await onShareImageWithLink({ shareUrl, invitation, mode: 'status' });
    } finally {
      setSharingImage(false);
    }
  };

  return (
    <div className={`flex flex-col ${compact ? 'gap-3' : 'gap-4'}`}>
      {previewUrl && (
        <div className="rounded-2xl bg-sand/70 border border-linen p-3 flex flex-col items-center gap-2">
          <img
            src={previewUrl}
            alt="Pratinjau hasil bingkai siap diunduh"
            className="max-h-[34vh] w-auto rounded-2xl shadow-md border border-wheat bg-paper"
          />
          <span className="text-[11px] font-semibold text-ink-soft tabular-nums">
            {project.title} · {project.aspectRatio} · {exportW} × {exportH} px · PNG
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={onDownloadPng}
        className="w-full min-h-[48px] px-5 rounded-xl bg-sage-600 text-paper border-2 border-sage-700 font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-sage-700 active:translate-y-[1px] transition shadow-[0_3px_0_#3e3050]"
      >
        <Download className="w-4 h-4" />
        Unduh Gambar (.PNG)
      </button>

      <div className="rounded-2xl border border-sage-200 bg-sage-50 p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-sage-700 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Bagikan Bingkai Ini
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="text-[11px] font-bold text-sage-700 inline-flex items-center gap-1 hover:text-sage-600"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Tersalin' : 'Salin Link'}
          </button>
        </div>

        <p className="text-xs text-sage-700/90 leading-relaxed">
          Ajak teman atau keluarga ikut memakai bingkai ini dengan link yang sama.
        </p>

        <button
          type="button"
          onClick={handleWhatsApp}
          className="w-full min-h-[44px] px-4 rounded-xl bg-leaf-600 text-paper text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-leaf-700 active:scale-[0.99] transition"
        >
          <MessageCircle className="w-4 h-4" />
          Bagikan ke WhatsApp
        </button>

        <button
          type="button"
          onClick={handleStatus}
          disabled={sharingImage}
          className="w-full min-h-[42px] px-4 rounded-xl border border-leaf-200 bg-leaf-50 text-leaf-700 text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-leaf-200/40 disabled:opacity-60 transition"
        >
          {sharingImage ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Menyiapkan gambar...
            </>
          ) : (
            <>
              <ImageIcon className="w-4 h-4" />
              Share WA Status / Foto + Link
            </>
          )}
        </button>
      </div>

      <button
        type="button"
        onClick={onStartOwn}
        className="w-full min-h-[40px] px-4 rounded-xl border border-wheat bg-cream-bg text-ink-soft text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-sand hover:text-ink transition"
      >
        <Plus className="w-3.5 h-3.5" />
        Buat Bingkai Sendiri
      </button>
    </div>
  );
};

export default function App() {
  const initialShareId = useMemo(
    () => (typeof window !== 'undefined' ? getShareIdFromSearch(window.location.search) : null),
    []
  );

  const [history, setHistory] = useState<HistoryState<TwibbonProject>>(() =>
    createHistory(createDefaultProject('lebaran-ceria'))
  );
  const project = history.present;
  const undoAvailable = canUndo(history);
  const redoAvailable = canRedo(history);
  const [showWelcome, setShowWelcome] = useState(!initialShareId);
  const [isViewerMode, setIsViewerMode] = useState(Boolean(initialShareId));
  const [loadingSharedLink, setLoadingSharedLink] = useState(Boolean(initialShareId));
  const [currentShareId, setCurrentShareId] = useState<string | null>(initialShareId);
  const [isDirtySinceShare, setIsDirtySinceShare] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [studioStep, setStudioStep] = useState<StudioStepId>(initialShareId ? 'foto' : 'desain');
  const [designSubTab, setDesignSubTab] = useState<DesignSubTab>('template');
  const [sheetSize, setSheetSize] = useState<SheetSize>('medium');

  const [selectedStickerUid, setSelectedStickerUid] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<'primary' | 'secondary' | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [mobilePreviewUrl, setMobilePreviewUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const suppressDirtyRef = useRef(false);
  const lastHistoryMetaRef = useRef<{ key: string | null; time: number }>({
    key: null,
    time: 0,
  });
  const sheetScrollRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const sheetHandleRef = useRef<HTMLDivElement | null>(null);
  const reopenPillRef = useRef<HTMLDivElement | null>(null);
  const sheetSizeRef = useRef<SheetSize>(sheetSize);
  sheetSizeRef.current = sheetSize;

  // Bind native non-passive touch listeners + window mouse listeners on the mobile sheet grabber zone.
  // Native touchmove with { passive: false } is required so iOS Safari does not hijack vertical swipes
  // for page bounce/scroll. Live height tracking lets the sheet visibly grow/shrink across all 3 stops.
  useEffect(() => {
    const handleEl = sheetHandleRef.current;
    if (!handleEl || sheetSize === 'collapsed') return;

    let active = false;
    let mode: 'touch' | 'mouse' | null = null;
    let startY = 0;
    let startHeight = 0;
    let deltaY = 0;
    let startSize: SheetSize = 'medium';
    let samples: { y: number; t: number }[] = [];

    const recordSample = (y: number) => {
      const now = performance.now();
      samples.push({ y, t: now });
      const cutoff = now - 110;
      while (samples.length > 2 && samples[0].t < cutoff) {
        samples.shift();
      }
    };

    const computeVelocityY = () => {
      if (samples.length < 2) return 0;
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = Math.max(12, last.t - first.t);
      return (last.y - first.y) / dt;
    };

    const startDrag = (clientY: number, kind: 'touch' | 'mouse') => {
      const sheetEl = sheetRef.current;
      if (!sheetEl) return;
      active = true;
      mode = kind;
      startY = clientY;
      deltaY = 0;
      startSize = sheetSizeRef.current;
      startHeight = sheetEl.getBoundingClientRect().height;
      samples = [];
      recordSample(clientY);

      sheetEl.style.animation = 'none';
      sheetEl.style.transition = 'none';
      sheetEl.style.maxHeight = 'calc(100dvh - 132px)';
      sheetEl.style.overflow = 'hidden';
      sheetEl.style.height = `${startHeight}px`;
    };

    const moveDrag = (clientY: number) => {
      if (!active) return;
      const sheetEl = sheetRef.current;
      if (!sheetEl) return;
      deltaY = clientY - startY;
      recordSample(clientY);

      const maxH = Math.max(320, window.innerHeight - 132);
      const nextH = Math.max(0, Math.min(maxH, startHeight - deltaY));
      sheetEl.style.height = `${nextH}px`;
    };

    const endDrag = () => {
      if (!active) return;
      const sheetEl = sheetRef.current;
      const totalDeltaY = deltaY;
      const velocityY = computeVelocityY();
      const prevSize = startSize;

      active = false;
      mode = null;
      deltaY = 0;
      samples = [];

      if (sheetEl) {
        sheetEl.style.transition = '';
        sheetEl.style.height = '';
        sheetEl.style.maxHeight = '';
        sheetEl.style.overflow = '';
        sheetEl.style.transform = '';
      }

      if (Math.abs(totalDeltaY) < 8) {
        setSheetSize((s) => (s === 'large' ? 'medium' : 'large'));
        return;
      }

      setSheetSize(resolveSheetSnapAfterDrag(prevSize, totalDeltaY, velocityY));
    };

    const onTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      if (e.touches.length !== 1) return;
      startDrag(e.touches[0].clientY, 'touch');
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!active || mode !== 'touch') return;
      if (e.cancelable) e.preventDefault();
      moveDrag(e.touches[0].clientY);
    };

    const onTouchEnd = () => {
      if (mode !== 'touch') return;
      endDrag();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!active || mode !== 'mouse') return;
      moveDrag(e.clientY);
    };

    const onMouseUp = () => {
      if (mode !== 'mouse') return;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      endDrag();
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      e.preventDefault();
      startDrag(e.clientY, 'mouse');
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };

    handleEl.addEventListener('touchstart', onTouchStart, { passive: true });
    handleEl.addEventListener('touchmove', onTouchMove, { passive: false });
    handleEl.addEventListener('touchend', onTouchEnd, { passive: true });
    handleEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
    handleEl.addEventListener('mousedown', onMouseDown);

    return () => {
      handleEl.removeEventListener('touchstart', onTouchStart);
      handleEl.removeEventListener('touchmove', onTouchMove);
      handleEl.removeEventListener('touchend', onTouchEnd);
      handleEl.removeEventListener('touchcancel', onTouchEnd);
      handleEl.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [sheetSize, showWelcome, studioStep]);

  // Allow swiping UP from the minimized/collapsed bar to reopen to medium or large
  useEffect(() => {
    const pillEl = reopenPillRef.current;
    if (!pillEl || sheetSize !== 'collapsed') return;

    let active = false;
    let startY = 0;
    let startTime = 0;
    let deltaY = 0;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      active = true;
      startY = e.touches[0].clientY;
      startTime = performance.now();
      deltaY = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!active) return;
      const dy = e.touches[0].clientY - startY;
      deltaY = dy;
      if (dy < -6) {
        if (e.cancelable) e.preventDefault();
        pillEl.style.transform = `translate(-50%, ${Math.max(-90, dy * 0.65)}px)`;
      }
    };

    const onTouchEnd = () => {
      if (!active) return;
      active = false;
      const dt = Math.max(16, performance.now() - startTime);
      const velocityY = deltaY / dt;
      pillEl.style.transform = '';
      if (deltaY < -20) {
        const next = resolveSheetSnapAfterDrag('collapsed', deltaY, velocityY);
        if (next !== 'collapsed') {
          setSheetSize(next);
        }
      }
    };

    pillEl.addEventListener('touchstart', onTouchStart, { passive: true });
    pillEl.addEventListener('touchmove', onTouchMove, { passive: false });
    pillEl.addEventListener('touchend', onTouchEnd, { passive: true });
    pillEl.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      pillEl.removeEventListener('touchstart', onTouchStart);
      pillEl.removeEventListener('touchmove', onTouchMove);
      pillEl.removeEventListener('touchend', onTouchEnd);
      pillEl.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [sheetSize, showWelcome, studioStep]);

  const allowedSteps = useMemo(() => getAllowedSteps(isViewerMode), [isViewerMode]);
  const currentStepIndex = Math.max(0, allowedSteps.indexOf(studioStep));
  const currentStepMeta = STEP_META[studioStep];
  const currentShareUrl = currentShareId ? buildTemplateShareUrl(currentShareId) : null;
  const activeEditorTab = studioStep === 'desain' ? designSubTab : studioStep === 'selesai' ? 'foto' : studioStep;

  const showToast = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const copyTextToClipboard = useCallback(
    async (text: string, label: string) => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const area = document.createElement('textarea');
          area.value = text;
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          document.body.removeChild(area);
        }
        showToast(label);
      } catch {
        showToast('Tidak dapat menyalin otomatis. Silakan salin manual.', 'err');
      }
    },
    [showToast]
  );

  // Boot: verify Firestore connectivity & load shared link (?t=...) if present
  useEffect(() => {
    let active = true;
    void testConnection();

    const shareId = getShareIdFromSearch(window.location.search);
    if (shareId) {
      setLoadingSharedLink(true);
      setShowWelcome(false);
      setIsViewerMode(true);
      fetchSharedTemplateById(shareId)
        .then((loaded) => {
          if (!active) return;
          if (!loaded) {
            setIsViewerMode(false);
            setCurrentShareId(null);
            setShowWelcome(true);
            showToast('Link bingkai tidak ditemukan atau sudah tidak berlaku.', 'err');
            return;
          }
          clearFrameCache();
          suppressDirtyRef.current = true;
          const syncedMode = resolvePhotoModeForFrame(loaded.project.customFrame.mode);
          lastHistoryMetaRef.current = { key: null, time: 0 };
          setHistory(
            createHistory({
              ...loaded.project,
              photoMode: syncedMode,
            })
          );
          setCurrentShareId(loaded.shareId);
          setIsDirtySinceShare(false);
          setSelectedStickerUid(null);
          setSelectedTextId(null);
          setStudioStep('foto');
          setSheetSize('medium');
          showToast(
            `Bingkai "${loaded.project.title}" dimuat!`
          );
        })
        .catch(() => {
          if (active) {
            setIsViewerMode(false);
            setShowWelcome(true);
            showToast('Gagal memuat bingkai dari link privat.', 'err');
          }
        })
        .finally(() => {
          if (active) setLoadingSharedLink(false);
        });
    }

    return () => {
      active = false;
    };
  }, [showToast]);

  // Generate fresh PNG preview whenever user enters final step or opens download
  useEffect(() => {
    if (studioStep !== 'selesai') return;
    try {
      const url = exportProjectToDataUrl(project);
      setMobilePreviewUrl(url);
      setExportUrl(url);
    } catch {
      setMobilePreviewUrl(null);
    }
  }, [studioStep, project]);

  useEffect(() => {
    sheetScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [studioStep, designSubTab]);

  const commitProject = useCallback(
    (
      updater: (prev: TwibbonProject) => TwibbonProject,
      options?: { markDirty?: boolean; coalesceKey?: string }
    ) => {
      const now = Date.now();
      const coalesce = shouldCoalesceHistory(
        lastHistoryMetaRef.current.key,
        lastHistoryMetaRef.current.time,
        options?.coalesceKey,
        now
      );
      lastHistoryMetaRef.current = {
        key: options?.coalesceKey ?? null,
        time: now,
      };
      setHistory((prev) => pushHistory(prev, updater(prev.present), { coalesce }));
      if (options?.markDirty) {
        if (suppressDirtyRef.current) {
          suppressDirtyRef.current = false;
        } else {
          setIsDirtySinceShare(true);
        }
      }
    },
    []
  );

  const mutateProject = useCallback(
    (updater: (prev: TwibbonProject) => TwibbonProject, coalesceKey?: string) => {
      commitProject(updater, { markDirty: true, coalesceKey });
    },
    [commitProject]
  );

  const handleUndo = useCallback(() => {
    if (!canUndo(history)) return;
    lastHistoryMetaRef.current = { key: null, time: 0 };
    const nextHistory = undoHistory(history);
    setHistory(nextHistory);
    setSelectedStickerUid((curr) =>
      curr && nextHistory.present.stickers.some((s) => s.uid === curr) ? curr : null
    );
    if (!isViewerMode) {
      setIsDirtySinceShare(true);
    }
  }, [history, isViewerMode]);

  const handleRedo = useCallback(() => {
    if (!canRedo(history)) return;
    lastHistoryMetaRef.current = { key: null, time: 0 };
    const nextHistory = redoHistory(history);
    setHistory(nextHistory);
    setSelectedStickerUid((curr) =>
      curr && nextHistory.present.stickers.some((s) => s.uid === curr) ? curr : null
    );
    if (!isViewerMode) {
      setIsDirtySinceShare(true);
    }
  }, [history, isViewerMode]);

  // Desktop keyboard shortcuts: Ctrl/Cmd+Z (Undo), Ctrl/Cmd+Shift+Z or Ctrl+Y (Redo)
  useEffect(() => {
    if (showWelcome || loadingSharedLink || cameraOpen || shareOpen || exportOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === 'z' && e.shiftKey) || (key === 'y' && !e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showWelcome, loadingSharedLink, cameraOpen, shareOpen, exportOpen, handleUndo, handleRedo]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const goToStep = (step: StudioStepId) => {
    if (!allowedSteps.includes(step)) return;
    setStudioStep(step);
    if (step === 'selesai') {
      setSelectedStickerUid(null);
      setSelectedTextId(null);
      setSheetSize('large');
    } else if (sheetSize === 'collapsed') {
      setSheetSize('medium');
    }
  };

  const handleStartNewDesign = () => {
    const fresh = createDefaultProject('lebaran-ceria');
    clearFrameCache();
    lastHistoryMetaRef.current = { key: null, time: 0 };
    setHistory(
      createHistory({
        ...fresh,
        photoMode: 'shape',
      })
    );
    setCurrentShareId(null);
    setIsDirtySinceShare(false);
    setIsViewerMode(false);
    setSelectedStickerUid(null);
    setSelectedTextId(null);
    setDesignSubTab('template');
    setStudioStep('desain');
    setSheetSize('medium');
    setShowWelcome(false);
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      // ignore restricted history error
    }
  };

  const handleBackToWelcome = () => {
    setShowWelcome(true);
    setShareOpen(false);
    setExportOpen(false);
    setSelectedStickerUid(null);
    setSelectedTextId(null);
  };

  const handleSelectTemplate = (templateId: string) => {
    if (isViewerMode) return;
    const tpl = getTemplateById(templateId);
    mutateProject((prev) => {
      const prevTpl = getTemplateById(prev.templateId);
      const preset = getAdaptiveLayoutForRatio(tpl, prev.aspectRatio);
      return {
        ...prev,
        title: tpl.name,
        templateId: tpl.id,
        photoMode: 'shape',
        photoShape: tpl.defaultShape,
        customFrame: {
          ...prev.customFrame,
          mode: 'template',
          shapeScale: preset.shapeScale,
          shapeYOffset: preset.shapeYOffset,
        },
        textSlots: [
          {
            ...prev.textSlots[0],
            text:
              prev.textSlots[0].text === prevTpl.defaultPrimaryText
                ? tpl.defaultPrimaryText
                : prev.textSlots[0].text,
            fontId: tpl.defaultPrimaryFont,
            color: tpl.defaultTextColor,
            accentColor: tpl.defaultTextAccent,
            stylePreset: tpl.defaultPrimaryStyle,
            x: preset.primaryText.x,
            y: preset.primaryText.y,
            size: preset.primaryText.size,
          },
          {
            ...prev.textSlots[1],
            text:
              prev.textSlots[1].text === prevTpl.defaultSecondaryText
                ? tpl.defaultSecondaryText
                : prev.textSlots[1].text,
            fontId: tpl.defaultSecondaryFont,
            color: '#FBF6EE',
            accentColor: tpl.secondaryColor,
            stylePreset: tpl.defaultSecondaryStyle,
            x: preset.secondaryText.x,
            y: preset.secondaryText.y,
            size: preset.secondaryText.size,
          },
        ],
      };
    });
  };

  const handleChangeRatio = useCallback(
    (aspectRatio: AspectRatio) => {
      if (isViewerMode) return;
      mutateProject((prev) => {
        const tpl = getTemplateById(prev.templateId);
        const preset = getAdaptiveLayoutForRatio(tpl, aspectRatio);
        return {
          ...prev,
          aspectRatio,
          customFrame: {
            ...prev.customFrame,
            shapeScale: preset.shapeScale,
            shapeYOffset: preset.shapeYOffset,
          },
          textSlots: [
            {
              ...prev.textSlots[0],
              x: preset.primaryText.x,
              y: preset.primaryText.y,
              size: preset.primaryText.size,
            },
            {
              ...prev.textSlots[1],
              x: preset.secondaryText.x,
              y: preset.secondaryText.y,
              size: preset.secondaryText.size,
            },
          ],
        };
      });
    },
    [isViewerMode, mutateProject]
  );

  const handlePhotoFileSelected = async (file: File) => {
    try {
      const dataUrl = await readAndCompressImage(file, {
        maxSide: 1400,
        preserveTransparency: file.type === 'image/png',
        quality: 0.88,
      });
      commitProject((prev) => ({
        ...prev,
        photoUrl: dataUrl,
        photoMode: resolvePhotoModeForFrame(prev.customFrame.mode),
        photoTransform: { x: 0, y: 0, scale: 1, rotation: 0 },
      }));
      showToast('Foto berhasil dimasukkan!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat foto.', 'err');
    }
  };

  const handleImportCustomFrame = async (file: File) => {
    if (isViewerMode) return;
    try {
      const dataUrl = await readAndCompressImage(file, {
        maxSide: 1440,
        preserveTransparency: true,
      });
      clearFrameCache();
      mutateProject((prev) => ({
        ...prev,
        photoMode: 'background',
        customFrame: {
          ...prev.customFrame,
          mode: 'imported',
          importedFrameUrl: dataUrl,
          importedFrameName: file.name,
          overlayOpacity: 1,
        },
      }));
      showToast('Frame custom PNG dipasang paling atas! Foto otomatis jadi background.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal impor desain.', 'err');
    }
  };

  const handleCameraCapture = (dataUrl: string) => {
    commitProject((prev) => ({
      ...prev,
      photoUrl: dataUrl,
      photoMode: resolvePhotoModeForFrame(prev.customFrame.mode),
      photoTransform: { x: 0, y: 0, scale: 1, rotation: 0 },
    }));
    showToast('Foto dari kamera siap diatur!');
  };

  const handleUpdatePhotoTransform = useCallback(
    (transform: PhotoTransform) => {
      commitProject((prev) => ({ ...prev, photoTransform: transform }), {
        markDirty: false,
        coalesceKey: 'photo-transform',
      });
    },
    [commitProject]
  );

  const handleUpdateTextSlot = useCallback(
    (id: 'primary' | 'secondary', patch: Partial<TextSlot>) => {
      if (isViewerMode) return;
      mutateProject(
        (prev) => ({
          ...prev,
          textSlots: prev.textSlots.map((slot) =>
            slot.id === id ? { ...slot, ...patch } : slot
          ) as [TextSlot, TextSlot],
        }),
        `text-slot-${id}`
      );
    },
    [isViewerMode, mutateProject]
  );

  const handleUpdateTextPos = useCallback(
    (id: 'primary' | 'secondary', x: number, y: number) => {
      if (isViewerMode) return;
      mutateProject(
        (prev) => ({
          ...prev,
          textSlots: prev.textSlots.map((slot) =>
            slot.id === id ? { ...slot, x, y } : slot
          ) as [TextSlot, TextSlot],
        }),
        `text-pos-${id}`
      );
    },
    [isViewerMode, mutateProject]
  );

  const handleAddSticker = (stickerId: string) => {
    if (isViewerMode) return;
    const uid = `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const offset = (project.stickers.length % 5) * 0.03;
    const item: StickerItem = {
      uid,
      stickerId,
      x: Math.min(0.8, 0.25 + offset),
      y: Math.min(0.75, 0.22 + offset),
      scale: 0.92,
      rotation: 0,
    };
    mutateProject((prev) => ({ ...prev, stickers: [...prev.stickers, item] }));
    setSelectedStickerUid(uid);
    setSelectedTextId(null);
    showToast('Stiker ditambahkan! Geser di pratinjau.');
  };

  const handleUpdateSticker = useCallback(
    (uid: string, patch: Partial<StickerItem>) => {
      if (isViewerMode) return;
      mutateProject(
        (prev) => ({
          ...prev,
          stickers: prev.stickers.map((s) => (s.uid === uid ? { ...s, ...patch } : s)),
        }),
        `sticker-${uid}`
      );
    },
    [isViewerMode, mutateProject]
  );

  const handleDeleteSticker = useCallback(
    (uid: string) => {
      if (isViewerMode) return;
      mutateProject((prev) => ({
        ...prev,
        stickers: prev.stickers.filter((s) => s.uid !== uid),
      }));
      setSelectedStickerUid((curr) => (curr === uid ? null : curr));
    },
    [isViewerMode, mutateProject]
  );

  const handleUpdateCustomFrame = useCallback(
    (patch: Partial<CustomFrameConfig>) => {
      if (isViewerMode) return;
      mutateProject(
        (prev) => {
          const nextMode = patch.mode ?? prev.customFrame.mode;
          return {
            ...prev,
            photoMode: patch.mode ? resolvePhotoModeForFrame(nextMode) : prev.photoMode,
            customFrame: { ...prev.customFrame, ...patch },
          };
        },
        'custom-frame'
      );
    },
    [isViewerMode, mutateProject]
  );

  const handlePublishOnline = async (options: {
    shareMessage: string;
    includePhoto: boolean;
  }): Promise<string | null> => {
    if (isViewerMode) return currentShareUrl;
    setPublishing(true);
    try {
      const res = await publishSharedTemplate(project, options);
      setCurrentShareId(res.shareId);
      setIsDirtySinceShare(false);
      try {
        window.history.replaceState(null, '', `?t=${res.shareId}`);
      } catch {
        // ignore history error
      }
      showToast('Link privat berhasil dibuat! Hanya pemilik link yang bisa membuka.');
      return res.shareUrl;
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('Quota exceeded')
          ? 'Kuota harian database tercapai. Coba lagi besok.'
          : 'Gagal membuat link privat. Periksa koneksi internet Anda.';
      showToast(msg, 'err');
      return null;
    } finally {
      setPublishing(false);
    }
  };

  const handleOpenDownloadModal = () => {
    setSelectedStickerUid(null);
    setSelectedTextId(null);
    try {
      const url = exportProjectToDataUrl(project);
      setExportUrl(url);
      setExportOpen(true);
    } catch {
      showToast('Gagal menyiapkan gambar PNG. Coba ulangi.', 'err');
    }
  };

  const triggerPngDownload = (url: string) => {
    const slug = (project.title || 'bingkai-ceria')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'bingkai-ceria'}-${project.aspectRatio.replace(':', 'x')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadPng = () => {
    const url = mobilePreviewUrl || exportUrl || exportProjectToDataUrl(project);
    triggerPngDownload(url);
    showToast('Gambar PNG berhasil diunduh!');
  };

  const handleShareImageWithLink = async (options: {
    shareUrl: string;
    invitation: string;
    mode: 'status' | 'photo';
  }) => {
    let dataUrl = exportUrl;
    try {
      dataUrl = exportProjectToDataUrl(project);
      setExportUrl(dataUrl);
      setMobilePreviewUrl(dataUrl);
    } catch {
      showToast('Gagal menyiapkan gambar untuk dibagikan.', 'err');
      return;
    }

    const message = formatWhatsAppText(
      project.title,
      options.invitation,
      options.shareUrl
    );

    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], 'bingkai-ceria.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: project.title,
          text: message,
          files: [file],
        });
        showToast('Siap dibagikan ke WhatsApp / Status!');
        return;
      }
    } catch {
      // Fall through to download + copy if browser doesn't support file sharing
    }

    triggerPngDownload(dataUrl);
    await copyTextToClipboard(
      message,
      'Gambar diunduh & ajakan + link disalin! Tinggal unggah ke WA Status.'
    );
  };

  const handleQuickWhatsAppFromExport = async () => {
    const url = isViewerMode
      ? currentShareUrl
      : currentShareUrl && !isDirtySinceShare
      ? currentShareUrl
      : await handlePublishOnline({
          shareMessage: buildDefaultInvitation(project.title, project.templateId),
          includePhoto: false,
        });
    if (!url) return;
    const msg = formatWhatsAppText(
      project.title,
      buildDefaultInvitation(project.title, project.templateId),
      url
    );
    window.open(buildWhatsAppUrl(msg), '_blank', 'noopener,noreferrer');
  };

  const handleQuickStatusFromExport = async () => {
    const url = isViewerMode
      ? currentShareUrl
      : currentShareUrl && !isDirtySinceShare
      ? currentShareUrl
      : await handlePublishOnline({
          shareMessage: buildDefaultInvitation(project.title, project.templateId),
          includePhoto: false,
        });
    if (!url) return;
    await handleShareImageWithLink({
      shareUrl: url,
      invitation: buildDefaultInvitation(project.title, project.templateId),
      mode: 'status',
    });
  };

  const sharedEditorPanelProps = {
    project,
    selectedStickerUid,
    selectedTextId,
    isViewerMode,
    onSelectTemplate: handleSelectTemplate,
    onRequestUploadPhoto: () => photoInputRef.current?.click(),
    onOpenCamera: () => setCameraOpen(true),
    onRemovePhoto: () =>
      commitProject((prev) => ({
        ...prev,
        photoUrl: null,
        photoTransform: { x: 0, y: 0, scale: 1, rotation: 0 },
      })),
    onChangePhotoShape: (photoShape: PhotoShape) => {
      if (!isViewerMode) mutateProject((prev) => ({ ...prev, photoShape }));
    },
    onChangePhotoFilter: (photoFilter: PhotoFilter) =>
      commitProject((prev) => ({ ...prev, photoFilter })),
    onUpdatePhotoTransform: handleUpdatePhotoTransform,
    onResetPhotoTransform: () =>
      commitProject((prev) => ({
        ...prev,
        photoTransform: { x: 0, y: 0, scale: 1, rotation: 0 },
      })),
    onUpdateTextSlot: handleUpdateTextSlot,
    onSelectText: (id: 'primary' | 'secondary') => {
      if (!isViewerMode) setSelectedTextId(id);
    },
    onAddSticker: handleAddSticker,
    onUpdateSticker: handleUpdateSticker,
    onDeleteSticker: handleDeleteSticker,
    onImportCustomFrame: handleImportCustomFrame,
    onUpdateCustomFrame: handleUpdateCustomFrame,
    onClearCustomFrame: () => {
      if (isViewerMode) return;
      mutateProject((prev) => ({
        ...prev,
        photoMode: 'shape',
        customFrame: {
          ...prev.customFrame,
          mode: 'template',
          importedFrameUrl: null,
          importedFrameName: null,
        },
      }));
    },
    onChangeRatio: isViewerMode ? undefined : handleChangeRatio,
  };

  const { width: exportW, height: exportH } = getCanvasDimensions(project.aspectRatio);

  // ==================== WELCOME SCREEN (FRESH VISIT) ====================
  if (showWelcome) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-cream-bg text-ink">
        <header className="h-14 lg:h-16 bg-paper/95 backdrop-blur-md border-b-2 border-linen px-4 lg:px-8 flex items-center justify-between">
          <span className="font-display text-xl lg:text-2xl font-extrabold tracking-tight text-sage-700 inline-flex items-center gap-2">
            <Frame className="w-5 h-5 text-apricot-500 stroke-[2.5]" />
            BingkaiCeria
          </span>
          <span className="text-xs font-bold text-ink-soft hidden sm:inline">
            Studio Bingkai Anak Muslim
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-[28px] bg-paper border-2 border-wheat shadow-[0_6px_0_rgba(47,39,56,0.12)] p-7 sm:p-9 flex flex-col items-center text-center gap-6 animate-page-step">
            <div className="relative">
              <div className="w-22 h-22 rounded-3xl bg-sage-50 border-2 border-sage-200 flex items-center justify-center shadow-[0_4px_0_rgba(80,63,100,0.16)]">
                <Frame className="w-11 h-11 text-sage-600 stroke-[2.4]" />
              </div>
              <span className="absolute -top-2.5 -right-2.5 w-9 h-9 rounded-full bg-apricot-100 border-2 border-ink/80 shadow-[0_2px_0_rgba(47,39,56,0.18)] flex items-center justify-center">
                <FilledSmileIcon className="w-5 h-5 text-apricot-600" />
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
              BingkaiCeria
            </h1>

            <button
              type="button"
              onClick={handleStartNewDesign}
              className="w-full min-h-[54px] px-6 rounded-2xl bg-sage-600 text-paper border-2 border-sage-700 font-display text-base font-extrabold inline-flex items-center justify-center gap-2 hover:bg-sage-700 active:translate-y-[2px] active:shadow-[0_2px_0_#3e3050] transition shadow-[0_4px_0_#3e3050]"
            >
              <Plus className="w-5 h-5 stroke-[2.8]" />
              Buat Baru
            </button>
          </div>
        </main>

        <footer className="mt-auto py-3 px-4 text-center text-[11px] font-medium text-ink-muted/80">
          dibuat oleh Bkf-354
        </footer>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed top-16 lg:top-auto lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-28px)] px-4 py-2 rounded-2xl text-xs font-bold shadow-lg text-center leading-snug animate-toast ${
              toast.tone === 'err' ? 'bg-berry-600 text-paper' : 'bg-sage-700 text-paper'
            }`}
          >
            {toast.text}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="h-[100dvh] lg:min-h-screen lg:h-auto flex flex-col bg-cream-bg text-ink overflow-hidden lg:overflow-visible">
      {/* Hidden photo file input */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Pilih file foto dari perangkat"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handlePhotoFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* Top Header */}
      <header className="shrink-0 sticky top-0 z-30 h-14 lg:h-16 bg-paper/95 backdrop-blur-md border-b-2 border-linen px-3.5 lg:px-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBackToWelcome}
          className="font-display text-base sm:text-lg lg:text-2xl font-extrabold tracking-tight text-sage-700 whitespace-nowrap shrink-0 flex items-center gap-1.5 lg:gap-2 hover:text-sage-600 transition-colors"
        >
          <Frame className="w-5 h-5 text-apricot-500 stroke-[2.5] shrink-0" />
          <span>BingkaiCeria</span>
        </button>

        {/* Desktop step nav (owner vs locked viewer) */}
        {!isViewerMode ? (
          <nav
            aria-label="Navigasi langkah editor"
            className="hidden lg:flex items-center gap-1.5 bg-sand/80 p-1 rounded-xl border-2 border-linen"
          >
            {allowedSteps
              .filter((s) => s !== 'selesai')
              .map((stepId) => {
                const meta = STEP_META[stepId];
                const Icon = meta.icon;
                const active = studioStep === stepId;
                return (
                  <button
                    key={stepId}
                    type="button"
                    onClick={() => goToStep(stepId)}
                    className={`min-h-[36px] px-3.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-sage-600 text-paper border-2 border-sage-700 shadow-[0_2px_0_#3e3050]'
                        : 'text-ink-soft hover:text-ink border-2 border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{meta.shortLabel}</span>
                  </button>
                );
              })}
          </nav>
        ) : (
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-sage-50 border-2 border-sage-200 text-xs font-bold text-sage-700">
            <Lock className="w-3.5 h-3.5" />
            <span>Mode Pengguna Link · Hanya Ubah Foto</span>
          </div>
        )}

        {/* Right Header Actions */}
        <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
          {/* Mobile Undo / Redo controls (owner & viewer) */}
          <div
            role="group"
            aria-label="Urungkan dan ulangi perubahan"
            className="lg:hidden inline-flex items-center gap-0.5 p-0.5 rounded-xl border-2 border-wheat bg-cream-bg shadow-[0_2px_0_rgba(47,39,56,0.08)]"
          >
            <button
              type="button"
              onClick={handleUndo}
              disabled={!undoAvailable}
              aria-label="Urungkan (Undo)"
              title="Urungkan (Undo)"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-ink hover:bg-sand active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent transition"
            >
              <Undo2 className="w-4 h-4 stroke-[2.4]" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!redoAvailable}
              aria-label="Ulangi (Redo)"
              title="Ulangi (Redo)"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-ink hover:bg-sand active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent transition"
            >
              <Redo2 className="w-4 h-4 stroke-[2.4]" />
            </button>
          </div>

          {!isViewerMode ? (
            <>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="hidden lg:inline-flex min-h-[42px] px-4 rounded-xl border-2 border-sage-200 bg-sage-50 text-sage-700 text-sm font-extrabold items-center gap-1.5 hover:bg-sage-100 active:translate-y-[1px] transition whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(80,63,100,0.14)]"
              >
                <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Link Privat</span>
              </button>
              <button
                type="button"
                onClick={handleOpenDownloadModal}
                className="hidden lg:inline-flex min-h-[42px] px-5 rounded-xl bg-sage-600 text-paper border-2 border-sage-700 text-sm font-extrabold items-center gap-1.5 hover:bg-sage-700 active:translate-y-[1px] transition whitespace-nowrap shrink-0 shadow-[0_3px_0_#3e3050]"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>Unduh Gambar</span>
              </button>
              <button
                type="button"
                onClick={handleBackToWelcome}
                className="lg:hidden min-h-[36px] px-2.5 rounded-xl border-2 border-wheat bg-sand/70 text-ink text-xs font-extrabold inline-flex items-center gap-1 hover:bg-sand transition whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-sage-700 stroke-[2.5]" />
                <span>Baru</span>
              </button>
            </>
          ) : (
            <>
              <span className="lg:hidden text-[11px] font-bold text-sage-700 bg-sage-50 border border-sage-200 px-2 py-1 rounded-full inline-flex items-center gap-1 whitespace-nowrap">
                <Lock className="w-3 h-3" />
                Foto
              </span>
              <button
                type="button"
                onClick={handleStartNewDesign}
                className="hidden lg:inline-flex min-h-[40px] px-3.5 rounded-xl border border-wheat bg-cream-bg text-ink text-xs font-bold items-center gap-1.5 hover:bg-sand transition whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-sage-700" />
                <span>Buat Bingkai Sendiri</span>
              </button>
              <button
                type="button"
                onClick={handleOpenDownloadModal}
                className="hidden lg:inline-flex min-h-[40px] px-4 rounded-xl bg-sage-600 text-paper text-xs font-bold items-center gap-1.5 hover:bg-sage-700 transition whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Gambar</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* ==================== MOBILE: LIVE CANVAS + PARTIAL MEDIUM-TO-LARGE SHEET ==================== */}
      <div className="lg:hidden relative flex-1 min-h-0 flex flex-col">
        {loadingSharedLink && (
          <div className="mx-3 mt-2 rounded-2xl bg-sage-50 border border-sage-200 px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-sage-700 shrink-0">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>Memuat bingkai dari link privat...</span>
          </div>
        )}

        {/* Full proportional Live Canvas Viewport — steady behind the overlapping sheet */}
        <div
          data-testid="mobile-canvas-viewport"
          className="flex-1 min-h-0 px-3 pt-4 pb-[90px] flex items-start justify-center overflow-hidden"
        >
          <CanvasStage
            project={project}
            selectedStickerUid={isViewerMode ? null : selectedStickerUid}
            selectedTextId={isViewerMode ? null : selectedTextId}
            onSelectSticker={isViewerMode ? () => {} : setSelectedStickerUid}
            onSelectText={isViewerMode ? () => {} : setSelectedTextId}
            onUpdatePhotoTransform={handleUpdatePhotoTransform}
            onUpdateSticker={handleUpdateSticker}
            onDeleteSticker={handleDeleteSticker}
            onUpdateTextPos={handleUpdateTextPos}
            onChangeRatio={handleChangeRatio}
            onResetPhoto={() => {
              commitProject((prev) => ({
                ...prev,
                photoTransform: { x: 0, y: 0, scale: 1, rotation: 0 },
              }));
              showToast('Posisi foto dikembalikan ke tengah.');
            }}
            onRequestUpload={() => photoInputRef.current?.click()}
            readOnlyElements={isViewerMode}
            hideRatioControls
            hideQuickToolbar
          />
        </div>

        {/* Floating Quick Action + Reopen Pill when Sheet is Collapsed (never shifts canvas) */}
        {sheetSize === 'collapsed' && (
          <>
            <div className="fixed left-1/2 -translate-x-1/2 bottom-[126px] z-20 flex items-center gap-2">
              {project.photoUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    commitProject((prev) => ({
                      ...prev,
                      photoTransform: { x: 0, y: 0, scale: 1, rotation: 0 },
                    }));
                    showToast('Posisi foto dikembalikan ke tengah.');
                  }}
                  className="min-h-[36px] px-3.5 rounded-full bg-paper/95 backdrop-blur-md border-2 border-wheat text-ink text-xs font-extrabold shadow-[0_2px_0_rgba(47,39,56,0.12)] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Reset Posisi</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="min-h-[36px] px-3.5 rounded-full bg-paper/95 backdrop-blur-md border-2 border-sage-200 text-sage-700 text-xs font-extrabold shadow-[0_2px_0_rgba(80,63,100,0.14)] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ImageIcon className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Pilih Foto</span>
                </button>
              )}
            </div>
            <div
              ref={reopenPillRef}
              data-testid="mobile-sheet-reopen"
              className="fixed left-1/2 -translate-x-1/2 bottom-[76px] z-30 sheet-grab-zone transition-transform duration-150"
            >
              <button
                type="button"
                onClick={() => setSheetSize(studioStep === 'selesai' ? 'large' : 'medium')}
                className="min-h-[42px] px-4 rounded-full bg-sage-600 text-paper border-2 border-sage-700 text-xs font-extrabold shadow-[0_3px_0_#3e3050] inline-flex items-center gap-1.5 hover:bg-sage-700 active:translate-y-[1px] transition"
              >
                <ChevronUp className="w-4 h-4 stroke-[2.5]" />
                <span>Buka {currentStepMeta.shortLabel}</span>
              </button>
            </div>
          </>
        )}

        {/* Overlapping Medium-to-Large Sheet anchored above Bottom Step Bar */}
        {sheetSize !== 'collapsed' && (
          <section
            ref={sheetRef}
            data-testid="mobile-editor-sheet"
            data-sheet-size={sheetSize}
            aria-label={`Panel ${currentStepMeta.shortLabel}`}
            className={`fixed left-0 right-0 bottom-[66px] z-25 rounded-t-[26px] bg-paper border-t-2 border-x-2 border-wheat shadow-[0_-12px_32px_rgba(47,39,56,0.18)] flex flex-col transition-[height,max-height] duration-200 ease-out animate-sheet-up will-change-[height] ${
              sheetSize === 'large' ? 'h-[74vh] max-h-[calc(100dvh-132px)]' : 'h-[48vh] max-h-[52vh]'
            }`}
          >
            {/* Sheet Drag/Resize Handle Bar */}
            <div className="shrink-0 px-3.5 pt-1 pb-2 border-b-2 border-linen flex flex-col gap-1">
              <div
                ref={sheetHandleRef}
                data-testid="mobile-sheet-grabber"
                className="sheet-grab-zone cursor-grab active:cursor-grabbing -mx-3.5 px-3.5 pt-1 flex flex-col gap-0.5"
              >
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Geser ke atas untuk memperbesar atau ke bawah untuk mengecilkan panel"
                  aria-orientation="vertical"
                  aria-valuemin={0}
                  aria-valuemax={2}
                  aria-valuenow={sheetSize === 'large' ? 2 : 1}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown' || e.key === 'Escape') {
                      setSheetSize((s) => (s === 'large' ? 'medium' : 'collapsed'));
                    } else if (e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSheetSize((s) => (s === 'large' ? 'medium' : 'large'));
                    }
                  }}
                  className="flex items-center justify-center py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 rounded-full"
                >
                  <span
                    aria-hidden="true"
                    className="w-16 h-1.5 rounded-full bg-ink/30 transition-colors"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pb-0.5">
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-extrabold text-ink truncate">
                      {isViewerMode && currentStepMeta.viewerTitle
                        ? currentStepMeta.viewerTitle
                        : currentStepMeta.title}
                    </h2>
                    <p className="text-[11px] text-ink-soft truncate">
                      {isViewerMode && currentStepMeta.viewerSubtitle
                        ? currentStepMeta.viewerSubtitle
                        : currentStepMeta.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={sheetSize === 'large' ? 'Ukuran sedang' : 'Perbesar panel'}
                      title={sheetSize === 'large' ? 'Ukuran sedang' : 'Perbesar panel'}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSheetSize((s) => (s === 'large' ? 'medium' : 'large'));
                      }}
                      className="w-8 h-8 rounded-lg bg-sand text-ink-soft hover:text-ink inline-flex items-center justify-center transition-colors"
                    >
                      {sheetSize === 'large' ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Lihat kanvas penuh"
                      title="Lihat kanvas penuh"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSheetSize('collapsed');
                      }}
                      className="w-8 h-8 rounded-lg bg-sand text-ink-soft hover:text-ink inline-flex items-center justify-center transition-colors"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Desain Sub-Tabs (Template | Custom) */}
              {!isViewerMode && studioStep === 'desain' && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-sand border-2 border-linen mt-0.5">
                  <button
                    type="button"
                    onClick={() => setDesignSubTab('template')}
                    className={`min-h-[34px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                      designSubTab === 'template'
                        ? 'bg-paper text-sage-700 border border-wheat shadow-[0_2px_0_rgba(47,39,56,0.12)]'
                        : 'text-ink-soft hover:text-ink border border-transparent'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesignSubTab('custom')}
                    className={`min-h-[34px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                      designSubTab === 'custom'
                        ? 'bg-paper text-sage-700 border border-wheat shadow-[0_2px_0_rgba(47,39,56,0.12)]'
                        : 'text-ink-soft hover:text-ink border border-transparent'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    Custom
                  </button>
                </div>
              )}
            </div>

            {/* Scrollable Sheet Body */}
            <div
              ref={sheetScrollRef}
              className="flex-1 min-h-0 overflow-y-auto studio-scroll px-3.5 py-3.5 flex flex-col gap-3.5"
            >
              {!isViewerMode && studioStep === 'desain' && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="mobile-project-title" className="text-xs font-bold text-ink">
                    Nama Kegiatan / Desain
                  </label>
                  <input
                    id="mobile-project-title"
                    type="text"
                    maxLength={48}
                    value={project.title}
                    onChange={(e) =>
                      mutateProject((prev) => ({ ...prev, title: e.target.value }), 'title')
                    }
                    placeholder="Contoh: Pesta Ceria Ramadhan"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-cream-bg border border-wheat text-sm font-bold text-ink focus:outline-none focus:bg-paper focus:border-sage-500"
                  />
                </div>
              )}

              {studioStep !== 'selesai' ? (
                <EditorPanel
                  activeTab={activeEditorTab}
                  hideHeader
                  {...sharedEditorPanelProps}
                />
              ) : isViewerMode && currentShareUrl ? (
                <ViewerShareCard
                  project={project}
                  shareUrl={currentShareUrl}
                  previewUrl={mobilePreviewUrl}
                  onDownloadPng={handleDownloadPng}
                  onShareImageWithLink={handleShareImageWithLink}
                  onCopyText={copyTextToClipboard}
                  onStartOwn={handleStartNewDesign}
                  compact
                />
              ) : (
                <div className="flex flex-col gap-3.5">
                  <div className="rounded-2xl bg-sand/70 border border-linen p-3 flex flex-col items-center gap-2">
                    {mobilePreviewUrl ? (
                      <img
                        src={mobilePreviewUrl}
                        alt="Hasil akhir bingkai siap diunduh dalam format PNG"
                        className="max-h-[34vh] w-auto rounded-2xl shadow-md border border-wheat bg-paper"
                      />
                    ) : (
                      <div className="py-10 text-xs text-ink-soft">Menyiapkan pratinjau PNG...</div>
                    )}
                    <p className="text-[11px] font-semibold text-ink-soft tabular-nums">
                      {project.title} · {project.aspectRatio} · {exportW} × {exportH} px · PNG
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="w-full min-h-[48px] px-5 rounded-xl bg-sage-600 text-paper font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-sage-700 active:scale-[0.99] transition"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Gambar (.PNG)
                  </button>

                  <SharePanelContent
                    project={project}
                    currentShareUrl={currentShareUrl}
                    isDirtySinceShare={isDirtySinceShare}
                    publishing={publishing}
                    onPublishOnline={handlePublishOnline}
                    onShareImageWithLink={handleShareImageWithLink}
                    onCopyText={copyTextToClipboard}
                    compact
                  />
                </div>
              )}

              {/* Inline Back / Next Navigation at bottom of sheet */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t-2 border-linen">
                <button
                  type="button"
                  disabled={currentStepIndex === 0}
                  onClick={() => goToStep(allowedSteps[currentStepIndex - 1])}
                  className="min-h-[40px] px-3.5 rounded-xl border-2 border-wheat bg-cream-bg text-ink text-xs font-extrabold inline-flex items-center gap-1 hover:bg-sand disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                  Kembali
                </button>
                {currentStepIndex < allowedSteps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => goToStep(allowedSteps[currentStepIndex + 1])}
                    className="min-h-[40px] px-4 rounded-xl bg-sage-600 text-paper border-2 border-sage-700 text-xs font-extrabold inline-flex items-center gap-1 hover:bg-sage-700 active:translate-y-[1px] transition shadow-[0_2px_0_#3e3050]"
                  >
                    <span>Lanjut: {STEP_META[allowedSteps[currentStepIndex + 1]].shortLabel}</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartNewDesign}
                    className="min-h-[40px] px-3.5 rounded-xl bg-apricot-500 text-paper border-2 border-apricot-700 text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-apricot-600 shadow-[0_2px_0_#6c451f] transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                    Buat Baru
                  </button>
                )}
              </div>

              <footer className="pt-1 pb-0.5 text-center text-[10px] font-medium text-ink-muted/75">
                dibuat oleh Bkf-354
              </footer>
            </div>
          </section>
        )}

        {/* Fixed Bottom Guided Step Tabs Bar */}
        <nav
          aria-label="Menu tahapan BingkaiCeria"
          className="fixed bottom-0 left-0 right-0 z-30 h-[66px] pb-safe bg-paper/95 backdrop-blur-md border-t-2 border-linen px-2 flex items-center"
        >
          <div
            className={`w-full grid gap-1 ${
              allowedSteps.length === 2 ? 'grid-cols-2' : 'grid-cols-5'
            }`}
          >
            {allowedSteps.map((stepId, idx) => {
              const meta = STEP_META[stepId];
              const Icon = meta.icon;
              const active = stepId === studioStep;
              const completed = idx < currentStepIndex;
              return (
                <button
                  key={stepId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (active && sheetSize !== 'collapsed') {
                      setSheetSize('collapsed');
                    } else {
                      goToStep(stepId);
                    }
                  }}
                  className={`min-h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-all ${
                    active
                      ? 'bg-sage-600 text-paper border-2 border-sage-700 shadow-[0_2px_0_#3e3050]'
                      : completed
                      ? 'bg-sage-50 text-sage-700 border-2 border-sage-200'
                      : 'text-ink-soft hover:bg-sand/70 hover:text-ink border-2 border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate leading-tight">{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* ==================== DESKTOP STUDIO WORKSPACE ==================== */}
      <main
        id="top"
        className="hidden lg:flex flex-1 w-full max-w-[1400px] mx-auto px-8 pt-5 pb-4 flex-col gap-4"
      >
        {loadingSharedLink && (
          <div className="rounded-2xl bg-sage-50 border border-sage-200 px-4 py-2.5 flex items-center gap-2 text-xs font-bold text-sage-700">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>Memuat bingkai dari link privat...</span>
          </div>
        )}

        {/* Compact Action Bar inside desktop workspace */}
        <div className="flex items-center justify-between gap-3 bg-paper rounded-2xl border-2 border-linen px-4 py-2.5 shadow-[0_3px_0_rgba(47,39,56,0.07)]">
          <div className="flex items-center gap-3 flex-1">
            {isViewerMode ? (
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-extrabold text-ink">
                  {project.title}
                </span>
                <span className="text-[11px] font-bold text-sage-700 bg-sage-50 border-2 border-sage-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Teks &amp; stiker dikunci
                </span>
              </div>
            ) : (
              <>
                <label htmlFor="project-title" className="sr-only">
                  Nama desain bingkai
                </label>
                <input
                  id="project-title"
                  type="text"
                  maxLength={48}
                  value={project.title}
                  onChange={(e) =>
                    mutateProject((prev) => ({ ...prev, title: e.target.value }), 'title')
                  }
                  placeholder="Nama kegiatan / desain..."
                  className="w-full max-w-xs min-h-[38px] px-3.5 rounded-xl bg-cream-bg border-2 border-wheat text-sm font-extrabold text-ink focus:outline-none focus:bg-paper focus:border-sage-600"
                />
                {currentShareUrl && (
                  <span className="text-xs font-bold text-sage-700 bg-sage-50 border-2 border-sage-200 px-2.5 py-1 rounded-full inline-flex items-center gap-1 whitespace-nowrap">
                    <Lock className="w-3 h-3" />
                    Link Privat Aktif
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop Undo / Redo controls */}
            <div
              role="group"
              aria-label="Urungkan dan ulangi perubahan"
              className="inline-flex items-center gap-0.5 p-0.5 rounded-xl border-2 border-wheat bg-cream-bg shadow-[0_2px_0_rgba(47,39,56,0.08)]"
            >
              <button
                type="button"
                onClick={handleUndo}
                disabled={!undoAvailable}
                aria-label="Urungkan (Undo)"
                title="Urungkan (Ctrl+Z)"
                className="min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-extrabold text-ink hover:bg-sand active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent transition whitespace-nowrap"
              >
                <Undo2 className="w-3.5 h-3.5 stroke-[2.4]" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!redoAvailable}
                aria-label="Ulangi (Redo)"
                title="Ulangi (Ctrl+Shift+Z)"
                className="min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-extrabold text-ink hover:bg-sand active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent transition whitespace-nowrap"
              >
                <Redo2 className="w-3.5 h-3.5 stroke-[2.4]" />
                <span>Redo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="min-h-[40px] px-3.5 rounded-xl border-2 border-wheat bg-cream-bg text-ink text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-sand transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(47,39,56,0.08)]"
            >
              <Upload className="w-3.5 h-3.5 text-sage-600 stroke-[2.5] shrink-0" />
              <span>Upload Foto</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="min-h-[40px] px-3.5 rounded-xl border-2 border-apricot-200 bg-apricot-50 text-apricot-700 text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-apricot-100 transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(135,87,40,0.14)]"
            >
              <Camera className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              <span>Kamera</span>
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="min-h-[40px] px-3.5 rounded-xl border-2 border-leaf-200 bg-leaf-50 text-leaf-700 text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-leaf-200/40 transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(57,100,76,0.14)]"
            >
              <Share2 className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              <span>Bagikan</span>
            </button>
            {!isViewerMode && (
              <button
                type="button"
                onClick={handleBackToWelcome}
                title="Mulai desain baru"
                aria-label="Mulai desain baru"
                className="min-h-[40px] px-3.5 rounded-xl border-2 border-wheat bg-cream-bg text-ink-soft text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-sand hover:text-ink transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(47,39,56,0.08)]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Baru</span>
              </button>
            )}
          </div>
        </div>

        {/* 2-Column Desktop Studio Grid */}
        <div className="grid grid-cols-[1fr_410px] gap-5 items-start">
          {/* Left: Live Interactive Stage */}
          <div className="flex flex-col items-center justify-center rounded-3xl bg-paper border-2 border-linen p-6 shadow-[0_4px_0_rgba(47,39,56,0.08)] min-h-[76vh]">
            <CanvasStage
              project={project}
              selectedStickerUid={isViewerMode ? null : selectedStickerUid}
              selectedTextId={isViewerMode ? null : selectedTextId}
              onSelectSticker={isViewerMode ? () => {} : setSelectedStickerUid}
              onSelectText={isViewerMode ? () => {} : setSelectedTextId}
              onUpdatePhotoTransform={handleUpdatePhotoTransform}
              onUpdateSticker={handleUpdateSticker}
              onDeleteSticker={handleDeleteSticker}
              onUpdateTextPos={handleUpdateTextPos}
              onChangeRatio={handleChangeRatio}
              onResetPhoto={() => {
                commitProject((prev) => ({
                  ...prev,
                  photoTransform: { x: 0, y: 0, scale: 1, rotation: 0 },
                }));
                showToast('Posisi foto dikembalikan ke tengah.');
              }}
              onRequestUpload={() => photoInputRef.current?.click()}
              readOnlyElements={isViewerMode}
              hideRatioControls
            />
          </div>

          {/* Right: Desktop Persistent Inspector Panel */}
          <aside
            aria-label="Panel Pengaturan Bingkai"
            className="flex flex-col rounded-3xl bg-paper border-2 border-linen shadow-[0_4px_0_rgba(47,39,56,0.08)] overflow-hidden max-h-[calc(100vh-148px)] sticky top-20"
          >
            {!isViewerMode ? (
              <div
                role="tablist"
                aria-label="Menu editor"
                className="grid grid-cols-4 border-b-2 border-linen bg-sand/80 p-1.5 gap-1"
              >
                {allowedSteps
                  .filter((s) => s !== 'selesai')
                  .map((stepId) => {
                    const meta = STEP_META[stepId];
                    const Icon = meta.icon;
                    const active = studioStep === stepId;
                    return (
                      <button
                        key={stepId}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => goToStep(stepId)}
                        className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold transition-all ${
                          active
                            ? 'bg-sage-600 text-paper border-2 border-sage-700 shadow-[0_2px_0_#3e3050]'
                            : 'text-ink-soft hover:text-ink hover:bg-paper/60 border-2 border-transparent'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="truncate">{meta.shortLabel}</span>
                      </button>
                    );
                  })}
              </div>
            ) : (
              <div className="px-5 py-3.5 border-b border-linen bg-sage-50 flex items-center gap-2 text-xs font-bold text-sage-700">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Hanya Upload &amp; Atur Foto (Mode Pengguna Link)</span>
              </div>
            )}

            {/* Sub-tabs inside Desain on desktop */}
            {!isViewerMode && studioStep === 'desain' && (
              <div className="px-5 pt-4 pb-0">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-sand border-2 border-linen">
                  <button
                    type="button"
                    onClick={() => setDesignSubTab('template')}
                    className={`min-h-[38px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                      designSubTab === 'template'
                        ? 'bg-paper text-sage-700 border border-wheat shadow-[0_2px_0_rgba(47,39,56,0.12)]'
                        : 'text-ink-soft hover:text-ink border border-transparent'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesignSubTab('custom')}
                    className={`min-h-[38px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                      designSubTab === 'custom'
                        ? 'bg-paper text-sage-700 border border-wheat shadow-[0_2px_0_rgba(47,39,56,0.12)]'
                        : 'text-ink-soft hover:text-ink border border-transparent'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    Custom
                  </button>
                </div>
              </div>
            )}

            <div className="p-5 overflow-y-auto studio-scroll flex-1">
              {isViewerMode && studioStep === 'selesai' && currentShareUrl ? (
                <ViewerShareCard
                  project={project}
                  shareUrl={currentShareUrl}
                  onDownloadPng={handleDownloadPng}
                  onShareImageWithLink={handleShareImageWithLink}
                  onCopyText={copyTextToClipboard}
                  onStartOwn={handleStartNewDesign}
                />
              ) : (
                <EditorPanel
                  activeTab={activeEditorTab}
                  {...sharedEditorPanelProps}
                />
              )}
            </div>
          </aside>
        </div>

        <footer className="mt-auto pt-1 text-center text-[11px] font-medium text-ink-muted/80">
          dibuat oleh Bkf-354
        </footer>
      </main>

      {/* Modals */}
      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
      />

      {isViewerMode && currentShareUrl ? (
        shareOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bagikan bingkai ini"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2f2738]/45 backdrop-blur-sm"
          >
            <div className="w-full max-w-md max-h-[90vh] rounded-3xl bg-paper shadow-[0_8px_0_rgba(47,39,56,0.16)] border-2 border-wheat overflow-hidden flex flex-col animate-sheet-up">
              <div className="flex items-center justify-between px-5 py-4 border-b border-linen">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    Simpan &amp; Bagikan
                  </h2>
                  <p className="text-xs text-ink-soft mt-0.5">
                    Link asli bingkai tetap aman &amp; tidak berubah
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup dialog bagikan"
                  onClick={() => setShareOpen(false)}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-ink-soft hover:bg-sand transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto studio-scroll flex-1">
                <ViewerShareCard
                  project={project}
                  shareUrl={currentShareUrl}
                  onDownloadPng={handleDownloadPng}
                  onShareImageWithLink={handleShareImageWithLink}
                  onCopyText={copyTextToClipboard}
                  onStartOwn={() => {
                    setShareOpen(false);
                    handleStartNewDesign();
                  }}
                />
              </div>
            </div>
          </div>
        )
      ) : (
        <ShareModal
          open={shareOpen}
          project={project}
          currentShareUrl={currentShareUrl}
          isDirtySinceShare={isDirtySinceShare}
          publishing={publishing}
          onClose={() => setShareOpen(false)}
          onPublishOnline={handlePublishOnline}
          onShareImageWithLink={handleShareImageWithLink}
          onCopyText={copyTextToClipboard}
        />
      )}

      <ExportModal
        open={exportOpen}
        project={project}
        exportUrl={exportUrl}
        onClose={() => setExportOpen(false)}
        onDownload={handleDownloadPng}
        onOpenShareModal={() => setShareOpen(true)}
        onQuickWhatsApp={() => void handleQuickWhatsAppFromExport()}
        onShareStatusWithPhoto={() => void handleQuickStatusFromExport()}
      />

      {/* Quiet warm feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-16 lg:top-auto lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-28px)] px-4 py-2 rounded-2xl text-xs font-bold shadow-lg text-center leading-snug animate-toast ${
            toast.tone === 'err' ? 'bg-berry-600 text-paper' : 'bg-sage-700 text-paper'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
