import type { TwibbonProject } from '../types';

export const PROJECTS_STORAGE_KEY = 'twibbonceria_projects_v1';
export const DRAFT_STORAGE_KEY = 'twibbonceria_draft_v1';

const MAX_SAVED_PROJECTS = 18;

export function isValidProjectShape(value: unknown): value is TwibbonProject {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    typeof v.templateId === 'string' &&
    Array.isArray(v.textSlots) &&
    v.textSlots.length === 2 &&
    Array.isArray(v.stickers) &&
    typeof v.aspectRatio === 'string'
  );
}

export function sortProjectsByDate(projects: TwibbonProject[]): TwibbonProject[] {
  return [...projects].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function parseProjectsJson(raw: string | null): TwibbonProject[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortProjectsByDate(parsed.filter(isValidProjectShape));
  } catch {
    return [];
  }
}

export function loadSavedProjects(): TwibbonProject[] {
  try {
    return parseProjectsJson(localStorage.getItem(PROJECTS_STORAGE_KEY));
  } catch {
    return [];
  }
}

export interface SaveResult {
  ok: boolean;
  projects: TwibbonProject[];
  error?: string;
}

export function upsertSavedProject(project: TwibbonProject): SaveResult {
  const existing = loadSavedProjects();
  const nextItem: TwibbonProject = { ...project, updatedAt: Date.now() };
  const filtered = existing.filter((p) => p.id !== project.id);
  const nextList = [nextItem, ...filtered].slice(0, MAX_SAVED_PROJECTS);

  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(nextList));
    return { ok: true, projects: nextList };
  } catch {
    // Try saving without oversized thumbnail or photo cache if quota hit
    try {
      const lighter = nextList.map((item, idx) =>
        idx === 0 ? item : { ...item, thumbnailUrl: undefined }
      );
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(lighter));
      return { ok: true, projects: lighter };
    } catch {
      return {
        ok: false,
        projects: existing,
        error: 'Penyimpanan penuh. Hapus beberapa karya lama untuk menyimpan.',
      };
    }
  }
}

export function deleteSavedProject(id: string): TwibbonProject[] {
  const next = loadSavedProjects().filter((p) => p.id !== id);
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadDraftProject(): TwibbonProject | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidProjectShape(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraftProject(project: TwibbonProject): boolean {
  try {
    const draftCopy: TwibbonProject = {
      ...project,
      thumbnailUrl: undefined,
    };
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftCopy));
    return true;
  } catch {
    // If photo data URL is too large for draft, persist design settings without photo
    try {
      const lightCopy: TwibbonProject = {
        ...project,
        photoUrl: null,
        thumbnailUrl: undefined,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(lightCopy));
      return false;
    } catch {
      return false;
    }
  }
}

/**
 * Downscale an imported image/photo File into a smooth data URL that keeps
 * exports crisp while preventing localStorage overflow on mobile cameras.
 */
export function readAndCompressImage(
  file: File,
  options: { maxSide?: number; preserveTransparency?: boolean; quality?: number } = {}
): Promise<string> {
  const { maxSide = 1400, preserveTransparency = false, quality = 0.88 } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('File gambar tidak valid.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxSide / Math.max(w, h, 1));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const mime =
          preserveTransparency || file.type === 'image/png' || file.type === 'image/webp'
            ? 'image/png'
            : 'image/jpeg';
        resolve(mime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function formatIndonesianDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}
