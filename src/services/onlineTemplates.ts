import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { TwibbonProject } from '../types';
import { createProjectThumbnail } from '../utils/canvasRenderer';
import {
  buildTemplateShareUrl,
  generateShareId,
  hydrateProjectFromCloud,
  isValidShareId,
  sanitizeProjectForCloud,
  type HydratedCloudTemplate,
} from '../utils/shareUtils';

const SHARED_TEMPLATES_COL = 'shared_templates';
const SHARED_ASSETS_COL = 'shared_template_assets';
const MAX_THUMBNAIL_BYTES = 60000;
const MAX_ASSET_BYTES = 540000;

/**
 * Re-encode a data URL to a bounded size suitable for Firestore documents.
 */
function compressDataUrlToLimit(
  dataUrl: string,
  options: { maxSide: number; maxLength: number; preserveAlpha: boolean }
): Promise<string | null> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    return Promise.resolve(null);
  }
  if (dataUrl.length <= options.maxLength && options.preserveAlpha) {
    return Promise.resolve(dataUrl);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width || 1;
      const h = img.naturalHeight || img.height || 1;
      const attempts: Array<{ scale: number; mime: string; quality: number }> =
        options.preserveAlpha
          ? [
              { scale: Math.min(1, options.maxSide / Math.max(w, h)), mime: 'image/webp', quality: 0.85 },
              { scale: Math.min(1, (options.maxSide * 0.78) / Math.max(w, h)), mime: 'image/webp', quality: 0.72 },
              { scale: Math.min(1, (options.maxSide * 0.65) / Math.max(w, h)), mime: 'image/png', quality: 1 },
            ]
          : [
              { scale: Math.min(1, options.maxSide / Math.max(w, h)), mime: 'image/jpeg', quality: 0.78 },
              { scale: Math.min(1, (options.maxSide * 0.75) / Math.max(w, h)), mime: 'image/jpeg', quality: 0.64 },
              { scale: Math.min(1, (options.maxSide * 0.55) / Math.max(w, h)), mime: 'image/jpeg', quality: 0.52 },
            ];

      for (const att of attempts) {
        const targetW = Math.max(1, Math.round(w * att.scale));
        const targetH = Math.max(1, Math.round(h * att.scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const out = canvas.toDataURL(att.mime, att.quality);
        if (out.length <= options.maxLength && out.startsWith('data:image/')) {
          resolve(out);
          return;
        }
      }
      resolve(null);
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function buildCompactThumbnail(project: TwibbonProject): Promise<string> {
  try {
    const rawThumb = createProjectThumbnail(project);
    const compressed = await compressDataUrlToLimit(rawThumb, {
      maxSide: 320,
      maxLength: MAX_THUMBNAIL_BYTES,
      preserveAlpha: false,
    });
    return compressed ?? '';
  } catch {
    return '';
  }
}

export interface PublishOptions {
  shareMessage: string;
  includePhoto: boolean;
}

export interface PublishResult {
  shareId: string;
  shareUrl: string;
  item: HydratedCloudTemplate;
}

/**
 * Publish the current design as a private link-only immutable template (no login required).
 */
export async function publishSharedTemplate(
  project: TwibbonProject,
  options: PublishOptions
): Promise<PublishResult> {
  const shareId = generateShareId(10);
  const thumbnailData = await buildCompactThumbnail(project);

  // Separate optional custom PNG frame & optional shared photo into asset docs
  let frameAssetUrl: string | null = null;
  if (project.customFrame.mode === 'imported' && project.customFrame.importedFrameUrl) {
    frameAssetUrl = await compressDataUrlToLimit(project.customFrame.importedFrameUrl, {
      maxSide: 720,
      maxLength: MAX_ASSET_BYTES,
      preserveAlpha: true,
    });
  }

  let photoAssetUrl: string | null = null;
  if (options.includePhoto && project.photoUrl) {
    photoAssetUrl = await compressDataUrlToLimit(project.photoUrl, {
      maxSide: 760,
      maxLength: MAX_ASSET_BYTES,
      preserveAlpha: false,
    });
  }

  const payload = sanitizeProjectForCloud(
    project,
    shareId,
    options.shareMessage,
    thumbnailData,
    Boolean(frameAssetUrl),
    Boolean(photoAssetUrl)
  );

  const path = `${SHARED_TEMPLATES_COL}/${shareId}`;
  try {
    const batch = writeBatch(db);
    const templateRef = doc(db, SHARED_TEMPLATES_COL, shareId);
    batch.set(templateRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (frameAssetUrl) {
      const frameId = `${shareId}_frame`;
      batch.set(doc(db, SHARED_ASSETS_COL, frameId), {
        id: frameId,
        templateId: shareId,
        kind: 'frame',
        dataUrl: frameAssetUrl,
        createdAt: serverTimestamp(),
      });
    }

    if (photoAssetUrl) {
      const photoId = `${shareId}_photo`;
      batch.set(doc(db, SHARED_ASSETS_COL, photoId), {
        id: photoId,
        templateId: shareId,
        kind: 'photo',
        dataUrl: photoAssetUrl,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const shareUrl = buildTemplateShareUrl(shareId);
  const item = hydrateProjectFromCloud(
    { ...payload, updatedAt: Date.now() },
    frameAssetUrl,
    photoAssetUrl
  );

  return { shareId, shareUrl, item };
}

/**
 * Fetch a specific shared template (plus its optional frame/photo assets) strictly by unique share ID.
 */
export async function fetchSharedTemplateById(
  shareId: string
): Promise<HydratedCloudTemplate | null> {
  if (!isValidShareId(shareId)) return null;
  const path = `${SHARED_TEMPLATES_COL}/${shareId}`;
  try {
    const snap = await getDoc(doc(db, SHARED_TEMPLATES_COL, shareId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const cf = (raw.customFrame ?? {}) as Record<string, unknown>;

    let frameUrl: string | null = null;
    if (cf.hasCustomImage) {
      const frameSnap = await getDoc(doc(db, SHARED_ASSETS_COL, `${shareId}_frame`));
      if (frameSnap.exists()) {
        const d = frameSnap.data();
        if (typeof d.dataUrl === 'string') frameUrl = d.dataUrl;
      }
    }

    let photoUrl: string | null = null;
    if (cf.hasSharedPhoto) {
      const photoSnap = await getDoc(doc(db, SHARED_ASSETS_COL, `${shareId}_photo`));
      if (photoSnap.exists()) {
        const d = photoSnap.data();
        if (typeof d.dataUrl === 'string') photoUrl = d.dataUrl;
      }
    }

    return hydrateProjectFromCloud(raw, frameUrl, photoUrl);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
