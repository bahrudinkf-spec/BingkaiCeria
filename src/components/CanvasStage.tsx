import React, { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import type {
  AspectRatio,
  PhotoTransform,
  Point,
  StickerItem,
  TextBoundsRect,
  TwibbonProject,
} from '../types';
import {
  clamp,
  computePinchTransform,
  getCanvasDimensions,
  hitTestSticker,
  hitTestTextRects,
} from '../utils/geometry';
import { renderTwibbon } from '../utils/canvasRenderer';

interface CanvasStageProps {
  project: TwibbonProject;
  selectedStickerUid: string | null;
  selectedTextId: 'primary' | 'secondary' | null;
  onSelectSticker: (uid: string | null) => void;
  onSelectText: (id: 'primary' | 'secondary' | null) => void;
  onUpdatePhotoTransform: (transform: PhotoTransform) => void;
  onUpdateSticker: (uid: string, patch: Partial<StickerItem>) => void;
  onDeleteSticker: (uid: string) => void;
  onUpdateTextPos: (id: 'primary' | 'secondary', x: number, y: number) => void;
  onChangeRatio: (ratio: AspectRatio) => void;
  onResetPhoto: () => void;
  onRequestUpload: () => void;
  readOnlyElements?: boolean;
  hideRatioControls?: boolean;
  hideQuickToolbar?: boolean;
  compactMobile?: boolean;
}

interface DragState {
  kind: 'photo' | 'sticker' | 'text' | 'pinch-photo' | 'pinch-sticker';
  startPointer: Point;
  targetId?: string;
  initialPhoto: PhotoTransform;
  initialSticker?: StickerItem;
  initialText?: { x: number; y: number };
  pinchStartP1?: Point;
  pinchStartP2?: Point;
  moved: boolean;
}

const RATIOS: { id: AspectRatio; label: string }[] = [
  { id: '3:4', label: '3:4' },
  { id: '1:1', label: '1:1' },
  { id: '9:16', label: '9:16' },
];

export const CanvasStage: React.FC<CanvasStageProps> = ({
  project,
  selectedStickerUid,
  selectedTextId,
  onSelectSticker,
  onSelectText,
  onUpdatePhotoTransform,
  onUpdateSticker,
  onDeleteSticker,
  onUpdateTextPos,
  onChangeRatio,
  onResetPhoto,
  onRequestUpload,
  readOnlyElements = false,
  hideRatioControls = false,
  hideQuickToolbar = false,
  compactMobile = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textRectsRef = useRef<TextBoundsRect[]>([]);
  const rafRef = useRef<number | null>(null);
  const pointersRef = useRef<Map<number, Point>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const [renderTick, setRenderTick] = useState(0);
  const [gestureHint, setGestureHint] = useState<string | null>(null);

  const activeFontsKey = project.textSlots.map((s) => s.fontId).join(',');
  useEffect(() => {
    let active = true;
    if (document.fonts) {
      const loaders: Promise<FontFace[]>[] = [];
      for (const slot of project.textSlots) {
        const fontLabel =
          slot.fontId === 'titan'
            ? '"Titan One"'
            : slot.fontId === 'luckiest'
            ? '"Luckiest Guy"'
            : slot.fontId === 'chewy'
            ? '"Chewy"'
            : slot.fontId === 'baloo'
            ? '"Baloo 2"'
            : slot.fontId === 'pacifico'
            ? '"Pacifico"'
            : slot.fontId === 'quicksand'
            ? '"Quicksand"'
            : slot.fontId === 'nunito'
            ? '"Nunito"'
            : '"Fredoka"';
        loaders.push(document.fonts.load(`700 48px ${fontLabel}`).catch(() => []));
      }
      Promise.all([...loaders, document.fonts.ready]).then(() => {
        if (active) setRenderTick((t) => t + 1);
      });
    }
    return () => {
      active = false;
    };
  }, [activeFontsKey]);

  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const result = renderTwibbon(canvas, project, {
        interactive: true,
        selectedStickerUid,
        selectedTextId,
        onAssetReady: () => setRenderTick((t) => t + 1),
      });
      textRectsRef.current = result.textRects;
    });
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [project, selectedStickerUid, selectedTextId, renderTick]);

  const toCanvasPoint = (clientX: number, clientY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const { width, height } = getCanvasDimensions(project.aspectRatio);
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const pt = toCanvasPoint(e.clientX, e.clientY);
    pointersRef.current.set(e.pointerId, pt);

    const { width, height } = getCanvasDimensions(project.aspectRatio);
    const activePointers = Array.from(pointersRef.current.values());

    if (activePointers.length === 2) {
      const [p1, p2] = activePointers;
      if (!readOnlyElements && selectedStickerUid) {
        const sticker = project.stickers.find((s) => s.uid === selectedStickerUid);
        if (sticker) {
          dragRef.current = {
            kind: 'pinch-sticker',
            targetId: sticker.uid,
            startPointer: pt,
            initialPhoto: project.photoTransform,
            initialSticker: { ...sticker },
            pinchStartP1: p1,
            pinchStartP2: p2,
            moved: true,
          };
          setGestureHint('Cubit untuk ubah ukuran & putar stiker');
          return;
        }
      }
      dragRef.current = {
        kind: 'pinch-photo',
        startPointer: pt,
        initialPhoto: { ...project.photoTransform },
        pinchStartP1: p1,
        pinchStartP2: p2,
        moved: true,
      };
      setGestureHint('Cubit untuk zoom & putar foto');
      return;
    }

    if (!readOnlyElements) {
      const hitSticker = hitTestSticker(project.stickers, pt.x, pt.y, width, height);
      if (hitSticker) {
        onSelectSticker(hitSticker.uid);
        onSelectText(null);
        dragRef.current = {
          kind: 'sticker',
          targetId: hitSticker.uid,
          startPointer: pt,
          initialPhoto: { ...project.photoTransform },
          initialSticker: { ...hitSticker },
          moved: false,
        };
        return;
      }

      const hitText = hitTestTextRects(textRectsRef.current, pt.x, pt.y);
      if (hitText) {
        const slot = project.textSlots.find((s) => s.id === hitText);
        if (slot) {
          onSelectSticker(null);
          onSelectText(hitText);
          dragRef.current = {
            kind: 'text',
            targetId: hitText,
            startPointer: pt,
            initialPhoto: { ...project.photoTransform },
            initialText: { x: slot.x, y: slot.y },
            moved: false,
          };
          return;
        }
      }
    }

    onSelectSticker(null);
    onSelectText(null);
    dragRef.current = {
      kind: 'photo',
      startPointer: pt,
      initialPhoto: { ...project.photoTransform },
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    const pt = toCanvasPoint(e.clientX, e.clientY);
    pointersRef.current.set(e.pointerId, pt);

    const drag = dragRef.current;
    if (!drag) return;

    const { width, height } = getCanvasDimensions(project.aspectRatio);
    const activePointers = Array.from(pointersRef.current.values());

    if (drag.kind === 'pinch-photo' && activePointers.length >= 2 && drag.pinchStartP1 && drag.pinchStartP2) {
      const boxRef =
        project.photoMode === 'background'
          ? { w: width, h: height }
          : {
              w: Math.min(width, height) * project.customFrame.shapeScale,
              h: Math.min(width, height) * project.customFrame.shapeScale,
            };
      const next = computePinchTransform(
        drag.initialPhoto,
        drag.pinchStartP1,
        drag.pinchStartP2,
        activePointers[0],
        activePointers[1],
        boxRef.w,
        boxRef.h
      );
      onUpdatePhotoTransform(next);
      return;
    }

    if (
      drag.kind === 'pinch-sticker' &&
      drag.targetId &&
      drag.initialSticker &&
      activePointers.length >= 2 &&
      drag.pinchStartP1 &&
      drag.pinchStartP2
    ) {
      const res = computePinchTransform(
        {
          x: drag.initialSticker.x,
          y: drag.initialSticker.y,
          scale: drag.initialSticker.scale,
          rotation: drag.initialSticker.rotation,
        },
        drag.pinchStartP1,
        drag.pinchStartP2,
        activePointers[0],
        activePointers[1],
        width,
        height
      );
      onUpdateSticker(drag.targetId, {
        x: clamp(res.x, 0.05, 0.95),
        y: clamp(res.y, 0.05, 0.95),
        scale: clamp(res.scale, 0.4, 2.4),
        rotation: res.rotation,
      });
      return;
    }

    const dx = pt.x - drag.startPointer.x;
    const dy = pt.y - drag.startPointer.y;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;

    if (drag.kind === 'sticker' && drag.targetId && drag.initialSticker) {
      onUpdateSticker(drag.targetId, {
        x: clamp(drag.initialSticker.x + dx / width, 0.05, 0.95),
        y: clamp(drag.initialSticker.y + dy / height, 0.05, 0.95),
      });
      return;
    }

    if (drag.kind === 'text' && drag.targetId && drag.initialText) {
      onUpdateTextPos(
        drag.targetId as 'primary' | 'secondary',
        clamp(drag.initialText.x + dx / width, 0.12, 0.88),
        clamp(drag.initialText.y + dy / height, 0.06, 0.95)
      );
      return;
    }

    if (drag.kind === 'photo' && project.photoUrl) {
      const refW =
        project.photoMode === 'background'
          ? width
          : Math.min(width, height) * project.customFrame.shapeScale;
      const refH =
        project.photoMode === 'background'
          ? height
          : Math.min(width, height) * project.customFrame.shapeScale;
      onUpdatePhotoTransform({
        ...drag.initialPhoto,
        x: clamp(drag.initialPhoto.x + dx / refW, -1.5, 1.5),
        y: clamp(drag.initialPhoto.y + dy / refH, -1.5, 1.5),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    pointersRef.current.delete(e.pointerId);

    if (pointersRef.current.size === 0) {
      if (drag && drag.kind === 'photo' && !drag.moved && !project.photoUrl) {
        onRequestUpload();
      }
      dragRef.current = null;
      setGestureHint(null);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!project.photoUrl && !selectedStickerUid) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.06 : 0.06;
    if (selectedStickerUid) {
      const sticker = project.stickers.find((s) => s.uid === selectedStickerUid);
      if (sticker) {
        onUpdateSticker(sticker.uid, {
          scale: clamp(sticker.scale + delta, 0.4, 2.4),
        });
      }
      return;
    }
    onUpdatePhotoTransform({
      ...project.photoTransform,
      scale: clamp(project.photoTransform.scale + delta, 0.4, 4.0),
    });
  };

  const selectedSticker = selectedStickerUid
    ? project.stickers.find((s) => s.uid === selectedStickerUid) ?? null
    : null;

  const { width: logW, height: logH } = getCanvasDimensions(project.aspectRatio);
  const ratioStyle = { aspectRatio: `${logW} / ${logH}` };

  return (
    <section
      aria-label="Kanvas Bingkai Foto"
      className="flex flex-col items-center justify-center w-full gap-2.5"
    >
      {/* Live interactive canvas frame */}
      <div className="relative flex items-center justify-center w-full">
        <div
          style={ratioStyle}
          className={`relative rounded-2xl overflow-hidden shadow-[0_8px_0_rgba(47,39,56,0.13)] ring-2 ring-wheat checker-bg transition-[max-width] duration-200 ${
            compactMobile
              ? project.aspectRatio === '9:16'
                ? 'w-full max-w-[min(330px,calc(100vw-32px),calc((100dvh-204px)*0.5625))]'
                : project.aspectRatio === '1:1'
                ? 'w-full max-w-[min(360px,calc(100vw-32px),calc(100dvh-204px))]'
                : 'w-full max-w-[min(360px,calc(100vw-32px),calc((100dvh-204px)*0.75))]'
              : project.aspectRatio === '9:16'
              ? 'w-full max-w-[min(330px,calc(100vw-32px),calc((100dvh-204px)*0.5625))] lg:max-w-[min(420px,calc(68vh*0.5625))]'
              : project.aspectRatio === '1:1'
              ? 'w-full max-w-[min(360px,calc(100vw-32px),calc(100dvh-204px))] lg:max-w-[min(520px,66vh)]'
              : 'w-full max-w-[min(360px,calc(100vw-32px),calc((100dvh-204px)*0.75))] lg:max-w-[min(520px,calc(68vh*0.75))]'
          }`}
        >
          <canvas
            ref={canvasRef}
            data-testid="twibbon-canvas"
            role="img"
            aria-label={`Pratinjau bingkai foto ukuran ${project.aspectRatio}. ${
              project.photoUrl
                ? 'Geser atau cubit untuk mengatur posisi dan ukuran foto.'
                : 'Ketuk untuk menambahkan foto.'
            }`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className="w-full h-full block twibbon-canvas-touch cursor-grab active:cursor-grabbing"
          />

          {/* Floating quick sticker action bar when a sticker is selected */}
          {!readOnlyElements && selectedSticker && (
            <div
              role="toolbar"
              aria-label="Kontrol stiker terpilih"
              className="absolute top-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-full bg-paper/95 backdrop-blur-md shadow-md border border-wheat z-10"
            >
              <button
                type="button"
                aria-label="Perkecil stiker"
                onClick={() =>
                  onUpdateSticker(selectedSticker.uid, {
                    scale: clamp(selectedSticker.scale - 0.14, 0.4, 2.4),
                  })
                }
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink hover:bg-sand active:scale-95 transition"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Perbesar stiker"
                onClick={() =>
                  onUpdateSticker(selectedSticker.uid, {
                    scale: clamp(selectedSticker.scale + 0.14, 0.4, 2.4),
                  })
                }
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink hover:bg-sand active:scale-95 transition"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Putar stiker"
                onClick={() =>
                  onUpdateSticker(selectedSticker.uid, {
                    rotation: ((selectedSticker.rotation + 15 + 180) % 360) - 180,
                  })
                }
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink hover:bg-sand active:scale-95 transition"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Hapus stiker"
                onClick={() => onDeleteSticker(selectedSticker.uid)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-berry-600 hover:bg-berry-50 active:scale-95 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {gestureHint && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-ink/80 text-paper text-xs font-medium whitespace-nowrap">
              {gestureHint}
            </div>
          )}
        </div>
      </div>

      {/* Compact workspace toolbar beneath canvas — NO manual Bentuk/Background toggle */}
      {!hideQuickToolbar && (
        <div className="flex flex-wrap items-center justify-center gap-2 w-full max-w-xl px-1">
          {!hideRatioControls && (
            <div
              role="group"
              aria-label="Pilih ukuran rasio"
              className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-sand border border-wheat"
            >
              {RATIOS.map((r) => {
                const active = project.aspectRatio === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onChangeRatio(r.id)}
                    className={`min-h-[32px] px-2.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      active
                        ? 'bg-sage-600 text-paper shadow-xs'
                        : 'text-ink-soft hover:text-ink hover:bg-paper/60'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          )}

          {project.photoUrl ? (
            <button
              type="button"
              onClick={onResetPhoto}
              title="Reset posisi foto"
              aria-label="Reset posisi foto"
              className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-extrabold rounded-xl bg-paper border-2 border-wheat text-ink hover:bg-sand transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(47,39,56,0.08)]"
            >
              <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
              Reset Posisi
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestUpload}
              className="min-h-[40px] px-4 inline-flex items-center gap-1.5 text-xs font-extrabold rounded-xl bg-sage-50 border-2 border-sage-200 text-sage-700 hover:bg-sage-100 transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(80,63,100,0.14)]"
            >
              <ImagePlus className="w-3.5 h-3.5 stroke-[2.5]" />
              Pilih Foto
            </button>
          )}
        </div>
      )}

      {/* Tiny quiet gesture tip */}
      <p className="hidden lg:flex items-center gap-1.5 text-xs text-ink-muted">
        <Maximize2 className="w-3 h-3" />
        <span>
          {readOnlyElements
            ? 'Seret foto atau scroll untuk mengatur posisi & zoom'
            : 'Seret foto, teks, atau stiker langsung di kanvas · Scroll untuk zoom'}
        </span>
      </p>
    </section>
  );
};
