import type { CustomFrameMode, PhotoPlacementMode } from '../types';

export type StudioStepId = 'desain' | 'foto' | 'teks' | 'stiker' | 'selesai';
export type DesignSubTab = 'template' | 'custom';

/**
 * Custom imported PNG frames automatically place the user's photo as a full
 * background behind the frame overlay. Templates & Paint frames auto-use shape cutouts.
 */
export function resolvePhotoModeForFrame(mode: CustomFrameMode): PhotoPlacementMode {
  return mode === 'imported' ? 'background' : 'shape';
}

/**
 * Non-owner recipients opening a shared link can only change the photo
 * and download/share the result.
 */
export function getAllowedSteps(isViewerMode: boolean): StudioStepId[] {
  return isViewerMode
    ? ['foto', 'selesai']
    : ['desain', 'foto', 'teks', 'stiker', 'selesai'];
}

/**
 * Shape cutout controls are shown only to owners working with non-imported frames.
 */
export function shouldShowShapeControls(
  mode: CustomFrameMode,
  isViewerMode: boolean
): boolean {
  return !isViewerMode && mode !== 'imported';
}

/**
 * Only the design owner can edit ratio, frame, text, or stickers.
 */
export function canEditDesignElements(isViewerMode: boolean): boolean {
  return !isViewerMode;
}
