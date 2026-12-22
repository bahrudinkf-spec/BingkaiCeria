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

export type SheetSnapState = 'collapsed' | 'medium' | 'large';

/**
 * Resolves the next bottom-sheet snap state from a vertical drag gesture.
 * Positive deltaY / velocityY means dragging downward toward collapse.
 */
export function resolveSheetSnapAfterDrag(
  startSize: SheetSnapState,
  deltaY: number,
  velocityY: number
): SheetSnapState {
  // Fast downward flick
  if (velocityY > 0.35 && deltaY > 16) {
    if (startSize === 'large' && deltaY > 180) return 'collapsed';
    if (startSize === 'large') return 'medium';
    return 'collapsed';
  }

  // Fast upward flick
  if (velocityY < -0.35 && deltaY < -16) {
    if (startSize === 'collapsed' && deltaY < -120) return 'large';
    if (startSize === 'collapsed') return 'medium';
    return 'large';
  }

  // Slow drag by distance threshold
  if (startSize === 'large') {
    if (deltaY > 175) return 'collapsed';
    if (deltaY > 45) return 'medium';
    return 'large';
  }

  if (startSize === 'medium') {
    if (deltaY > 55) return 'collapsed';
    if (deltaY < -45) return 'large';
    return 'medium';
  }

  // collapsed
  if (deltaY < -150) return 'large';
  if (deltaY < -35) return 'medium';
  return 'collapsed';
}
