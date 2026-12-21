import React, { useId, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Info,
  Paintbrush,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AspectRatio,
  CustomFrameConfig,
  EditorTab,
  PhotoFilter,
  PhotoShape,
  PhotoTransform,
  StickerItem,
  TextSlot,
  TwibbonProject,
} from '../types';
import {
  COLOR_SWATCHES,
  FONT_OPTIONS,
  getFontFamily,
  PAINT_PALETTES,
  PHOTO_FILTER_OPTIONS,
  TEXT_STYLE_OPTIONS,
  TWIBBON_TEMPLATES,
} from '../data/templates';
import {
  ART_WORD_TEMPLATES,
  buildArtWordPatch,
  type ArtWordTemplate,
} from '../data/artWordTemplates';
import { STICKER_DEFINITIONS, stickerToDataUrl } from '../data/stickers';
import { PHOTO_SHAPE_LABELS } from '../utils/geometry';
import { shouldShowShapeControls } from '../utils/flowRules';

const ArtWordCardPreview: React.FC<{ tpl: ArtWordTemplate }> = ({ tpl }) => {
  const family = getFontFamily(tpl.fontId);
  const textStyle: React.CSSProperties = { fontFamily: family };

  if (tpl.id === 'bubble-retro') {
    return (
      <span
        style={{
          ...textStyle,
          color: tpl.color,
          WebkitTextStroke: `3px ${tpl.accentColor}`,
          paintOrder: 'stroke fill',
          textShadow: `0 0 0 ${tpl.rimColor}, 0 2px 0 ${tpl.rimColor}`,
        }}
        className="text-xl font-normal tracking-normal leading-none"
      >
        {tpl.sample}
      </span>
    );
  }
  if (tpl.id === 'munch-ribbon') {
    return (
      <span
        style={{
          ...textStyle,
          color: tpl.color,
          WebkitTextStroke: `4px ${tpl.accentColor}`,
          paintOrder: 'stroke fill',
          transform: 'rotate(-5deg)',
          borderBottom: `3px solid ${tpl.rimColor}`,
        }}
        className="text-xl font-bold leading-none pb-0.5 inline-block"
      >
        {tpl.sample}
      </span>
    );
  }
  if (tpl.id === 'super-3d') {
    return (
      <span
        style={{
          ...textStyle,
          color: tpl.color,
          WebkitTextStroke: `2px ${tpl.accentColor}`,
          paintOrder: 'stroke fill',
          textShadow: `2px 2px 0 ${tpl.accentColor}, 3px 3px 0 ${tpl.accentColor}, 4px 4px 0 ${tpl.rimColor}`,
          transform: 'rotate(-3deg)',
        }}
        className="text-xl font-normal tracking-wide leading-none inline-block"
      >
        {tpl.sample}
      </span>
    );
  }
  if (tpl.id === 'killside-3d') {
    return (
      <span
        style={{
          ...textStyle,
          color: tpl.color,
          WebkitTextStroke: `3px ${tpl.rimColor}`,
          paintOrder: 'stroke fill',
          textShadow: `-2px 2px 0 ${tpl.accentColor}, -3px 3px 0 ${tpl.accentColor}`,
          transform: 'rotate(-5deg)',
        }}
        className="text-xl font-normal tracking-wide leading-none inline-block"
      >
        {tpl.sample}
      </span>
    );
  }
  if (tpl.id === 'playful-cloud' || tpl.id === 'picnic-cutout' || tpl.id === 'dot-splash') {
    const colors = tpl.letterColors ?? [tpl.color, tpl.accentColor, tpl.rimColor];
    return (
      <span
        style={{
          ...textStyle,
          WebkitTextStroke: tpl.id === 'playful-cloud' ? '4px #FFFFFF' : undefined,
          paintOrder: 'stroke fill',
          filter:
            tpl.id === 'playful-cloud' ? 'drop-shadow(0 2px 2px rgba(15,23,42,0.18))' : undefined,
        }}
        className="text-xl font-extrabold leading-none inline-flex items-center"
      >
        {Array.from(tpl.sample).map((ch, idx) => (
          <span
            key={idx}
            style={{
              color: colors[idx % colors.length],
              transform: `translateY(${idx % 2 === 0 ? -1 : 1}px) rotate(${idx % 2 === 0 ? -3 : 3}deg)`,
            }}
            className="inline-block"
          >
            {ch}
          </span>
        ))}
      </span>
    );
  }
  if (tpl.id === 'paper-cut') {
    const colors = tpl.letterColors ?? [tpl.color, tpl.accentColor, tpl.rimColor];
    const tilts = [-8, 5, -4, 7];
    const shifts = [-1, 1.5, -1, 1];
    return (
      <span className="relative inline-flex items-center justify-center px-3 py-1">
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#F19449]/80"
        />
        <span
          aria-hidden="true"
          className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#F19449]/80"
        />
        <span
          aria-hidden="true"
          className="absolute -top-0.5 right-2.5 w-2 h-1 rounded-full bg-[#F4C427]/85 rotate-12"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 left-4 right-4 h-[2px] rounded-full bg-[#D981EC]/70"
        />
        <span
          style={{
            ...textStyle,
            filter: 'drop-shadow(1px 2px 0 rgba(60, 52, 45, 0.16))',
          }}
          className="text-xl font-normal leading-none inline-flex items-center gap-[2px]"
        >
          {Array.from(tpl.sample).map((ch, idx) => (
            <span
              key={idx}
              style={{
                color: colors[idx % colors.length],
                transform: `translateY(${shifts[idx % shifts.length]}px) rotate(${tilts[idx % tilts.length]}deg)`,
                WebkitTextStroke: '1px rgba(251, 246, 238, 0.55)',
                paintOrder: 'stroke fill',
              }}
              className="inline-block"
            >
              {ch}
            </span>
          ))}
        </span>
      </span>
    );
  }
  return <span style={textStyle}>{tpl.sample}</span>;
};

interface EditorPanelProps {
  activeTab: EditorTab;
  project: TwibbonProject;
  selectedStickerUid: string | null;
  selectedTextId: 'primary' | 'secondary' | null;
  onSelectTemplate: (templateId: string) => void;
  onRequestUploadPhoto: () => void;
  onOpenCamera: () => void;
  onRemovePhoto: () => void;
  onChangePhotoShape: (shape: PhotoShape) => void;
  onChangePhotoFilter: (filter: PhotoFilter) => void;
  onUpdatePhotoTransform: (transform: PhotoTransform) => void;
  onResetPhotoTransform: () => void;
  onUpdateTextSlot: (id: 'primary' | 'secondary', patch: Partial<TextSlot>) => void;
  onSelectText: (id: 'primary' | 'secondary') => void;
  onAddSticker: (stickerId: string) => void;
  onUpdateSticker: (uid: string, patch: Partial<StickerItem>) => void;
  onDeleteSticker: (uid: string) => void;
  onImportCustomFrame: (file: File) => void;
  onUpdateCustomFrame: (patch: Partial<CustomFrameConfig>) => void;
  onClearCustomFrame: () => void;
  onChangeRatio?: (ratio: AspectRatio) => void;
  isViewerMode?: boolean;
  hideHeader?: boolean;
}

const RATIO_OPTIONS: { id: AspectRatio; label: string; desc: string }[] = [
  { id: '3:4', label: '3:4', desc: 'Potret' },
  { id: '1:1', label: '1:1', desc: 'Persegi' },
  { id: '9:16', label: '9:16', desc: 'Story' },
];

const RatioPicker: React.FC<{
  value: AspectRatio;
  onChange: (ratio: AspectRatio) => void;
}> = ({ value, onChange }) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-xs font-bold text-ink">Ukuran / Rasio Gambar</span>
    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-sand border border-linen">
      {RATIO_OPTIONS.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`min-h-[40px] rounded-lg px-2 flex flex-col items-center justify-center transition-all ${
              active
                ? 'bg-sage-600 text-paper shadow-xs'
                : 'text-ink-soft hover:text-ink hover:bg-paper/60'
            }`}
          >
            <span className="text-xs font-bold leading-tight tabular-nums">{opt.label}</span>
            <span
              className={`text-[10px] leading-tight ${
                active ? 'text-paper/85' : 'text-ink-muted'
              }`}
            >
              {opt.desc}
            </span>
          </button>
        );
      })}
    </div>
  </div>
);

const SHAPE_LIST: PhotoShape[] = [
  'circle',
  'arch',
  'star8',
  'cloud',
  'heart',
  'rounded',
];

const ShapePreviewIcon: React.FC<{ shape: PhotoShape; active: boolean }> = ({
  shape,
  active,
}) => {
  const stroke = active ? '#FBF6EE' : '#2F756F';
  const fill = active ? 'rgba(255,255,255,0.28)' : 'rgba(47,117,111,0.12)';
  return (
    <svg viewBox="0 0 40 40" className="w-7 h-7" aria-hidden="true">
      {shape === 'circle' && (
        <circle cx="20" cy="20" r="14" fill={fill} stroke={stroke} strokeWidth="2.5" />
      )}
      {shape === 'rounded' && (
        <rect x="6" y="6" width="28" height="28" rx="8" fill={fill} stroke={stroke} strokeWidth="2.5" />
      )}
      {shape === 'arch' && (
        <path
          d="M8 33V19C8 12 15 8 20 5c5 3 12 7 12 14v14a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {shape === 'star8' && (
        <path
          d="M20 4l4.5 4.5H31v6.5L35.5 20 31 24.5V31h-6.5L20 35.5 15.5 31H9v-6.5L4.5 20 9 15.5V9h6.5z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {shape === 'cloud' && (
        <path
          d="M12 31a7 7 0 0 1-2-13.7A8 8 0 0 1 25 14a7 7 0 0 1 7 8 6.5 6.5 0 0 1-3 9z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {shape === 'heart' && (
        <path
          d="M20 33C11 26 6 20 6 14.5 6 10 9.5 7 13.5 7c2.8 0 5 1.4 6.5 3.6C21.5 8.4 23.7 7 26.5 7 30.5 7 34 10 34 14.5 34 20 29 26 20 33z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

export const EditorPanel: React.FC<EditorPanelProps> = ({
  activeTab,
  project,
  selectedStickerUid,
  selectedTextId,
  onSelectTemplate,
  onRequestUploadPhoto,
  onOpenCamera,
  onRemovePhoto,
  onChangePhotoShape,
  onChangePhotoFilter,
  onUpdatePhotoTransform,
  onResetPhotoTransform,
  onUpdateTextSlot,
  onSelectText,
  onAddSticker,
  onUpdateSticker,
  onDeleteSticker,
  onImportCustomFrame,
  onUpdateCustomFrame,
  onClearCustomFrame,
  onChangeRatio,
  isViewerMode = false,
  hideHeader = false,
}) => {
  const frameInputRef = useRef<HTMLInputElement | null>(null);
  const idPrefix = useId();
  const [stickerFilter, setStickerFilter] = useState<'semua' | 'islami' | 'ceria' | 'teks'>('semua');
  const [tplFilter, setTplFilter] = useState<'semua' | 'ramadhan' | 'sekolah' | 'kegiatan'>('semua');

  const editingTextId: 'primary' | 'secondary' = selectedTextId ?? 'primary';
  const activeTextSlot =
    project.textSlots.find((s) => s.id === editingTextId) ?? project.textSlots[0];
  const selectedSticker = selectedStickerUid
    ? project.stickers.find((s) => s.uid === selectedStickerUid) ?? null
    : null;

  const filteredTemplates =
    tplFilter === 'semua'
      ? TWIBBON_TEMPLATES
      : TWIBBON_TEMPLATES.filter((t) =>
          tplFilter === 'ramadhan'
            ? t.category.toLowerCase().includes('ramadhan') || t.category.toLowerCase().includes('idul')
            : tplFilter === 'sekolah'
            ? t.category.toLowerCase().includes('sekolah')
            : t.category.toLowerCase().includes('kegiatan')
        );

  const filteredStickers =
    stickerFilter === 'semua'
      ? STICKER_DEFINITIONS
      : STICKER_DEFINITIONS.filter((s) => s.category === stickerFilter);

  if (activeTab === 'template') {
    return (
      <div className="flex flex-col gap-3.5">
        {!hideHeader && (
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Pilih Tema Template
            </h2>
            <p className="text-xs text-ink-soft mt-0.5">
              Otomatis adaptif di ukuran 3:4, 1:1 &amp; 9:16
            </p>
          </div>
        )}

        {onChangeRatio && (
          <RatioPicker value={project.aspectRatio} onChange={onChangeRatio} />
        )}

        {/* Filter Buttons */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-sand">
          {(
            [
              { id: 'semua', label: 'Semua' },
              { id: 'ramadhan', label: 'Ramadhan' },
              { id: 'sekolah', label: 'Sekolah' },
              { id: 'kegiatan', label: 'Kegiatan' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTplFilter(f.id)}
              className={`flex-1 min-h-[34px] px-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                tplFilter === f.id
                  ? 'bg-paper text-ink shadow-xs'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {filteredTemplates.map((tpl) => {
            const active =
              project.customFrame.mode === 'template' &&
              project.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className={`group rounded-2xl overflow-hidden text-left border-2 transition-all bg-paper ${
                  active
                    ? 'border-sage-600 shadow-[0_3px_0_#503f64]'
                    : 'border-wheat hover:border-sage-200'
                }`}
              >
                <div
                  style={{ backgroundColor: tpl.topBgColor }}
                  className="relative aspect-[3/4] w-full overflow-hidden flex items-center justify-center"
                >
                  <img
                    src={tpl.imageUrl}
                    alt={tpl.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${
                      tpl.nativeRatio === '1:1' ? 'object-contain' : 'object-cover'
                    } group-hover:scale-[1.03] transition-transform duration-200`}
                  />
                  {active && (
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-sage-600 text-paper flex items-center justify-center shadow-sm">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="px-2.5 py-2">
                  <p className="font-display text-xs font-bold text-ink truncate">
                    {tpl.name}
                  </p>
                  <p className="text-[11px] text-ink-soft truncate">{tpl.category}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'foto') {
    const showShapes = shouldShowShapeControls(project.customFrame.mode, isViewerMode);
    const isCustomImported = project.customFrame.mode === 'imported';
    return (
      <div className="flex flex-col gap-4">
        {!hideHeader && (
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              {isViewerMode ? 'Masukkan Fotomu' : showShapes ? 'Atur Foto & Bentuk' : 'Atur Foto Background'}
            </h2>
            <p className="text-xs text-ink-soft mt-0.5">
              {isViewerMode
                ? 'Upload dari galeri atau jepret kamera, lalu geser & cubit di kanvas'
                : 'Upload dari galeri atau langsung jepret pakai kamera'}
            </p>
          </div>
        )}

        {/* Upload & Camera buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onRequestUploadPhoto}
            className="min-h-[48px] px-4 rounded-xl bg-sage-600 text-paper text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-sage-700 active:scale-[0.98] transition"
          >
            <ImagePlus className="w-4 h-4" />
            Galeri
          </button>
          <button
            type="button"
            onClick={onOpenCamera}
            className="min-h-[48px] px-4 rounded-xl bg-apricot-500 text-paper text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-apricot-600 active:scale-[0.98] transition"
          >
            <Camera className="w-4 h-4" />
            Kamera
          </button>
        </div>

        {/* Info note for custom imported PNG frames (auto background) */}
        {!isViewerMode && isCustomImported && (
          <div className="rounded-xl bg-sage-50 border border-sage-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-sage-700 leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Mode <strong>Frame Custom PNG</strong> aktif: fotomu otomatis menjadi background dan gambar frame yang diunggah selalu tampil paling atas.
            </span>
          </div>
        )}

        {/* Shape Selector (only for owner when using Template / Cat Ceria) */}
        {showShapes && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-ink">
                Bentuk Bingkai Foto
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SHAPE_LIST.map((shape) => {
                  const active = project.photoShape === shape;
                  return (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => onChangePhotoShape(shape)}
                      className={`min-h-[68px] rounded-xl flex flex-col items-center justify-center gap-1 border text-[11px] font-bold transition-all ${
                        active
                          ? 'bg-sage-600 text-paper border-sage-600 shadow-xs'
                          : 'bg-paper text-ink border-wheat hover:border-sage-200'
                      }`}
                    >
                      <ShapePreviewIcon shape={shape} active={active} />
                      <span>{PHOTO_SHAPE_LABELS[shape]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="photo-shape-size" className="font-bold text-ink">
                  Ukuran Bentuk Foto
                </label>
                <span className="text-ink-soft font-semibold tabular-nums">
                  {Math.round(project.customFrame.shapeScale * 100)}%
                </span>
              </div>
              <input
                id="photo-shape-size"
                type="range"
                min="0.42"
                max="0.9"
                step="0.01"
                value={project.customFrame.shapeScale}
                onChange={(e) =>
                  onUpdateCustomFrame({ shapeScale: parseFloat(e.target.value) })
                }
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="photo-shape-y" className="font-bold text-ink">
                  Posisi Atas-Bawah Bentuk
                </label>
                <span className="text-ink-soft font-semibold tabular-nums">
                  {Math.round(project.customFrame.shapeYOffset * 100)}
                </span>
              </div>
              <input
                id="photo-shape-y"
                type="range"
                min="-0.2"
                max="0.2"
                step="0.01"
                value={project.customFrame.shapeYOffset}
                onChange={(e) =>
                  onUpdateCustomFrame({ shapeYOffset: parseFloat(e.target.value) })
                }
                className="studio-slider"
              />
            </div>
          </div>
        )}

        {/* Sliders for Zoom & Rotation */}
        <div className="flex flex-col gap-3.5 pt-2 border-t border-linen">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="photo-zoom" className="font-bold text-ink">
                Ukuran / Zoom Foto
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {Math.round(project.photoTransform.scale * 100)}%
              </span>
            </div>
            <input
              id="photo-zoom"
              type="range"
              min="0.5"
              max="3.0"
              step="0.02"
              value={project.photoTransform.scale}
              onChange={(e) =>
                onUpdatePhotoTransform({
                  ...project.photoTransform,
                  scale: parseFloat(e.target.value),
                })
              }
              className="studio-slider"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="photo-rotate" className="font-bold text-ink">
                Putar Foto
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {Math.round(project.photoTransform.rotation)}°
              </span>
            </div>
            <input
              id="photo-rotate"
              type="range"
              min="-180"
              max="180"
              step="1"
              value={project.photoTransform.rotation}
              onChange={(e) =>
                onUpdatePhotoTransform({
                  ...project.photoTransform,
                  rotation: parseFloat(e.target.value),
                })
              }
              className="studio-slider"
            />
          </div>
        </div>

        {/* Light Photo Filters */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-ink">Suasana Warna Foto</span>
          <div className="flex flex-wrap gap-1.5">
            {PHOTO_FILTER_OPTIONS.map((f) => {
              const active = project.photoFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangePhotoFilter(f.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-sage-600 text-paper border-sage-600'
                      : 'bg-paper text-ink border-wheat hover:bg-sand/60'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {project.photoUrl && (
          <div className="flex items-center gap-2 pt-2 border-t border-linen">
            <button
              type="button"
              onClick={onResetPhotoTransform}
              className="flex-1 min-h-[40px] px-3 rounded-xl border border-wheat text-xs font-bold text-ink inline-flex items-center justify-center gap-1.5 hover:bg-sand/60 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Posisi
            </button>
            <button
              type="button"
              onClick={onRemovePhoto}
              className="min-h-[40px] px-3 rounded-xl border border-berry-200 text-xs font-bold text-berry-600 inline-flex items-center justify-center gap-1.5 hover:bg-berry-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Foto
            </button>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'teks') {
    const rotationVal = activeTextSlot.rotation ?? 0;
    const spacingVal = activeTextSlot.letterSpacing ?? 0;
    const curveVal = activeTextSlot.curve ?? 0;
    const depthVal = activeTextSlot.depth ?? 14;
    const showDecorVal = activeTextSlot.showDecor ?? true;

    return (
      <div className="flex flex-col gap-4">
        {!hideHeader && (
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Studio Teks &amp; Art-Word
            </h2>
            <p className="text-xs text-ink-soft mt-0.5">
              Pilih gaya Art-Word lalu atur miring, lengkung, jarak huruf, dan 3D
            </p>
          </div>
        )}

        {/* Slot Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-sand">
          {project.textSlots.map((slot, idx) => {
            const active = editingTextId === slot.id;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onSelectText(slot.id)}
                className={`min-h-[40px] px-2.5 rounded-lg text-xs font-bold transition-colors truncate ${
                  active
                    ? 'bg-paper text-ink shadow-xs'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                {idx === 0 ? 'Teks 1 (Utama)' : 'Teks 2 (Nama)'}
              </button>
            );
          })}
        </div>

        {/* Visibility + Text Input */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor={`${idPrefix}-text-slot-input`} className="text-xs font-bold text-ink">
              Isi {activeTextSlot.label}
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdateTextSlot(activeTextSlot.id, { visible: !activeTextSlot.visible })
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-sage-700 hover:text-sage-700"
            >
              {activeTextSlot.visible ? (
                <>
                  <Eye className="w-3.5 h-3.5" /> Tampil
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> Sembunyi
                </>
              )}
            </button>
          </div>
          <input
            id={`${idPrefix}-text-slot-input`}
            type="text"
            maxLength={60}
            value={activeTextSlot.text}
            placeholder="Ketik judul atau nama kegiatan..."
            onChange={(e) =>
              onUpdateTextSlot(activeTextSlot.id, { text: e.target.value })
            }
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-wheat bg-paper text-sm font-semibold text-ink focus:outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-200"
          />
          <span className="text-[11px] text-ink-muted">
            Tips: Geser teks langsung di atas kanvas untuk memindahkan posisi.
          </span>
        </div>

        {/* Art-Word Template Visual Cards (7 reference styles!) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink">
              Template Art-Word
            </span>
            <span className="text-[11px] text-ink-soft tabular-nums">
              {ART_WORD_TEMPLATES.length} gaya
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {ART_WORD_TEMPLATES.map((tpl, idx) => {
              const active = activeTextSlot.stylePreset === tpl.id;
              const isLastOdd =
                ART_WORD_TEMPLATES.length % 2 === 1 && idx === ART_WORD_TEMPLATES.length - 1;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    onUpdateTextSlot(activeTextSlot.id, buildArtWordPatch(tpl))
                  }
                  className={`rounded-2xl overflow-hidden text-left border-2 transition-all bg-paper active:scale-[0.98] ${
                    isLastOdd ? 'col-span-2' : ''
                  } ${
                    active
                      ? 'border-sage-600 shadow-[0_3px_0_#503f64]'
                      : 'border-wheat hover:border-sage-200'
                  }`}
                >
                  <div
                    style={{ backgroundColor: tpl.previewBg }}
                    className="h-14 flex items-center justify-center px-2 overflow-hidden"
                  >
                    <ArtWordCardPreview tpl={tpl} />
                  </div>
                  <div className="px-2.5 py-1.5 flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-ink truncate">
                        {tpl.name}
                      </p>
                      <p className="text-[10px] text-ink-soft truncate">
                        {tpl.subtitle}
                      </p>
                    </div>
                    {active && (
                      <Check className="w-3.5 h-3.5 text-sage-600 shrink-0" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Classic Style Chips */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-ink">Gaya Klasik &amp; Pita</span>
          <div className="flex flex-wrap gap-1.5">
            {TEXT_STYLE_OPTIONS.map((style) => {
              const active = activeTextSlot.stylePreset === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() =>
                    onUpdateTextSlot(activeTextSlot.id, {
                      stylePreset: style.id,
                      letterColors: undefined,
                    })
                  }
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-sage-600 text-paper border-sage-600'
                      : 'bg-paper text-ink border-wheat hover:bg-sand/60'
                  }`}
                >
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Smooth Effect Sliders (Size, Rotation, Spacing, Curve, 3D/Outline Depth) */}
        <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-sand/60 border border-linen">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink">Atur Bentuk &amp; Efek</span>
            <button
              type="button"
              onClick={() =>
                onUpdateTextSlot(activeTextSlot.id, {
                  rotation: 0,
                  letterSpacing: 0,
                  curve: 0,
                  depth: 14,
                })
              }
              className="text-[11px] font-bold text-sage-700 hover:text-sage-700 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Efek
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor={`${idPrefix}-text-size`} className="font-bold text-ink">
                Ukuran Huruf
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {activeTextSlot.size} px
              </span>
            </div>
            <input
              id={`${idPrefix}-text-size`}
              type="range"
              min="26"
              max="104"
              step="1"
              value={activeTextSlot.size}
              onChange={(e) =>
                onUpdateTextSlot(activeTextSlot.id, {
                  size: parseInt(e.target.value, 10),
                })
              }
              className="studio-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor={`${idPrefix}-text-rotation`} className="font-bold text-ink">
                Putar / Miring
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {rotationVal}°
              </span>
            </div>
            <input
              id={`${idPrefix}-text-rotation`}
              type="range"
              min="-25"
              max="25"
              step="1"
              value={rotationVal}
              onChange={(e) =>
                onUpdateTextSlot(activeTextSlot.id, {
                  rotation: parseInt(e.target.value, 10),
                })
              }
              className="studio-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor={`${idPrefix}-text-spacing`} className="font-bold text-ink">
                Jarak Antar Huruf
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {spacingVal} px
              </span>
            </div>
            <input
              id={`${idPrefix}-text-spacing`}
              type="range"
              min="-4"
              max="16"
              step="1"
              value={spacingVal}
              onChange={(e) =>
                onUpdateTextSlot(activeTextSlot.id, {
                  letterSpacing: parseInt(e.target.value, 10),
                })
              }
              className="studio-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor={`${idPrefix}-text-curve`} className="font-bold text-ink">
                Lengkungan Teks
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {curveVal === 0 ? 'Lurus' : `${curveVal > 0 ? '+' : ''}${curveVal}%`}
              </span>
            </div>
            <input
              id={`${idPrefix}-text-curve`}
              type="range"
              min="-80"
              max="80"
              step="2"
              value={curveVal}
              onChange={(e) =>
                onUpdateTextSlot(activeTextSlot.id, {
                  curve: parseInt(e.target.value, 10),
                })
              }
              className="studio-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor={`${idPrefix}-text-depth`} className="font-bold text-ink">
                Tebal Outline / 3D
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {depthVal} px
              </span>
            </div>
            <input
              id={`${idPrefix}-text-depth`}
              type="range"
              min="0"
              max="28"
              step="1"
              value={depthVal}
              onChange={(e) =>
                onUpdateTextSlot(activeTextSlot.id, {
                  depth: parseInt(e.target.value, 10),
                })
              }
              className="studio-slider"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateTextSlot(activeTextSlot.id, { showDecor: !showDecorVal })
            }
            className="min-h-[38px] px-3 rounded-xl border border-wheat bg-paper flex items-center justify-between text-xs font-bold text-ink hover:bg-sand/60 transition-colors"
          >
            <span>Hiasan Bintang, Titik &amp; Garis</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                showDecorVal
                  ? 'bg-sage-100 text-sage-700'
                  : 'bg-sand text-ink-soft'
              }`}
            >
              {showDecorVal ? 'Aktif' : 'Polos'}
            </span>
          </button>
        </div>

        {/* Font Choices */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-ink">Pilih Font</span>
          <div className="grid grid-cols-2 gap-2">
            {FONT_OPTIONS.map((font) => {
              const active = activeTextSlot.fontId === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() =>
                    onUpdateTextSlot(activeTextSlot.id, { fontId: font.id })
                  }
                  className={`min-h-[44px] px-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                    active
                      ? 'border-sage-600 bg-sage-50 text-sage-700'
                      : 'border-wheat bg-paper text-ink hover:border-sage-200'
                  }`}
                >
                  <span
                    style={{ fontFamily: font.family }}
                    className="text-sm font-bold truncate"
                  >
                    {font.sample}
                  </span>
                  <span className="text-[11px] text-ink-soft shrink-0 ml-1">
                    {font.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Text Color */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-ink">Warna Utama Huruf</span>
          <div className="grid grid-cols-6 gap-2">
            {COLOR_SWATCHES.map((hex) => {
              const active = activeTextSlot.color.toUpperCase() === hex.toUpperCase();
              return (
                <button
                  key={`text-${hex}`}
                  type="button"
                  aria-label={`Warna teks ${hex}`}
                  onClick={() =>
                    onUpdateTextSlot(activeTextSlot.id, {
                      color: hex,
                      letterColors: undefined,
                    })
                  }
                  style={{ backgroundColor: hex }}
                  className={`h-8 rounded-lg border transition-transform active:scale-95 ${
                    active
                      ? 'border-sage-600 ring-2 ring-sage-200 scale-105'
                      : 'border-wheat'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Accent / Outline / 3D Color */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-ink">
            Warna Outline / Pita / Blok 3D
          </span>
          <div className="grid grid-cols-6 gap-2">
            {COLOR_SWATCHES.map((hex) => {
              const active =
                activeTextSlot.accentColor.toUpperCase() === hex.toUpperCase();
              return (
                <button
                  key={`accent-${hex}`}
                  type="button"
                  aria-label={`Warna aksen ${hex}`}
                  onClick={() =>
                    onUpdateTextSlot(activeTextSlot.id, { accentColor: hex })
                  }
                  style={{ backgroundColor: hex }}
                  className={`h-8 rounded-lg border transition-transform active:scale-95 ${
                    active
                      ? 'border-sage-600 ring-2 ring-sage-200 scale-105'
                      : 'border-wheat'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Rim / Highlight / Swoosh Color */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-ink">
            Warna Garis Luar / Swoosh / Aksen
          </span>
          <div className="grid grid-cols-6 gap-2">
            {COLOR_SWATCHES.map((hex) => {
              const active =
                (activeTextSlot.rimColor ?? '#FFFFFF').toUpperCase() === hex.toUpperCase();
              return (
                <button
                  key={`rim-${hex}`}
                  type="button"
                  aria-label={`Warna rim ${hex}`}
                  onClick={() =>
                    onUpdateTextSlot(activeTextSlot.id, { rimColor: hex })
                  }
                  style={{ backgroundColor: hex }}
                  className={`h-8 rounded-lg border transition-transform active:scale-95 ${
                    active
                      ? 'border-sage-600 ring-2 ring-sage-200 scale-105'
                      : 'border-wheat'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Quick Vertical Position */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-linen">
          <span className="text-xs font-bold text-ink shrink-0">Posisi:</span>
          {[
            { label: 'Atas', y: 0.12 },
            { label: 'Tengah', y: 0.5 },
            { label: 'Bawah', y: activeTextSlot.id === 'primary' ? 0.84 : 0.915 },
          ].map((pos) => (
            <button
              key={pos.label}
              type="button"
              onClick={() =>
                onUpdateTextSlot(activeTextSlot.id, { x: 0.5, y: pos.y })
              }
              className="flex-1 min-h-[36px] rounded-lg border border-wheat bg-paper text-xs font-bold text-ink hover:bg-sand/60 transition-colors"
            >
              {pos.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'stiker') {
    return (
      <div className="flex flex-col gap-4">
        {!hideHeader && (
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Stiker Lucu Anak Muslim
            </h2>
            <p className="text-xs text-ink-soft mt-0.5">
              Ketuk stiker untuk menambahkan, lalu geser & cubit di kanvas
            </p>
          </div>
        )}

        {/* Category Filter */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-sand">
          {(
            [
              { id: 'semua', label: 'Semua' },
              { id: 'islami', label: 'Islami' },
              { id: 'ceria', label: 'Ceria' },
              { id: 'teks', label: 'Label' },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setStickerFilter(cat.id)}
              className={`flex-1 min-h-[34px] rounded-lg text-xs font-bold transition-colors ${
                stickerFilter === cat.id
                  ? 'bg-paper text-ink shadow-xs'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Selected Sticker Controls */}
        {selectedSticker && (
          <div className="p-3 rounded-2xl bg-sage-50 border border-sage-200 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sage-700">
                Atur Stiker Terpilih
              </span>
              <button
                type="button"
                onClick={() => onDeleteSticker(selectedSticker.uid)}
                className="text-xs font-bold text-berry-600 inline-flex items-center gap-1 hover:text-berry-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="sticker-size" className="text-[11px] font-bold text-sage-700">
                Ukuran ({Math.round(selectedSticker.scale * 100)}%)
              </label>
              <input
                id="sticker-size"
                type="range"
                min="0.45"
                max="2.2"
                step="0.05"
                value={selectedSticker.scale}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.uid, {
                    scale: parseFloat(e.target.value),
                  })
                }
                className="studio-slider"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="sticker-rot" className="text-[11px] font-bold text-sage-700">
                Putar ({Math.round(selectedSticker.rotation)}°)
              </label>
              <input
                id="sticker-rot"
                type="range"
                min="-180"
                max="180"
                step="1"
                value={selectedSticker.rotation}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.uid, {
                    rotation: parseFloat(e.target.value),
                  })
                }
                className="studio-slider"
              />
            </div>
          </div>
        )}

        {/* Sticker Grid */}
        <div className="grid grid-cols-4 gap-2">
          {filteredStickers.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onAddSticker(s.id)}
              title={`Tambah stiker ${s.label}`}
              aria-label={`Tambah stiker ${s.label}`}
              className="aspect-square rounded-2xl bg-paper border border-wheat hover:border-sage-500 hover:bg-sage-50 p-2 flex flex-col items-center justify-center transition-all active:scale-95"
            >
              <img
                src={stickerToDataUrl(s.svg)}
                alt={s.label}
                className="w-full h-full object-contain pointer-events-none"
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // activeTab === 'custom'
  return (
    <div className="flex flex-col gap-4">
      {!hideHeader && (
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Desain Custom &amp; Import
          </h2>
          <p className="text-xs text-ink-soft mt-0.5">
            Upload frame PNG sendiri (selalu di atas) atau pilih palet Cat Ceria
          </p>
        </div>
      )}

      {onChangeRatio && (
        <RatioPicker value={project.aspectRatio} onChange={onChangeRatio} />
      )}

      {/* Import Custom Frame File */}
      <div className="flex flex-col gap-2">
        <input
          ref={frameInputRef}
          type="file"
          accept="image/png,image/webp,image/jpeg"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportCustomFrame(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => frameInputRef.current?.click()}
          className="w-full min-h-[48px] px-4 rounded-xl border-2 border-dashed border-sage-200 bg-sage-50 text-sage-700 text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-sage-100/70 transition-colors"
        >
          <Upload className="w-4 h-4" />
          Import Desain / Frame PNG Sendiri
        </button>

        <p className="text-[11px] text-ink-soft leading-relaxed">
          Frame PNG yang diunggah otomatis berada di <strong>lapisan paling atas</strong>, dan fotomu di langkah berikutnya otomatis menjadi background penuh di belakangnya.
        </p>

        {project.customFrame.importedFrameUrl && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-paper border border-wheat text-xs">
            <span className="font-semibold text-ink truncate max-w-[190px]">
              {project.customFrame.importedFrameName || 'Frame custom'}
            </span>
            <button
              type="button"
              onClick={onClearCustomFrame}
              className="font-bold text-berry-600 hover:text-berry-700 shrink-0 ml-2"
            >
              Hapus
            </button>
          </div>
        )}
      </div>

      {/* Custom Paint Palettes */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
          <Paintbrush className="w-3.5 h-3.5 text-sage-600" />
          <span>Palet Bingkai Cat Ceria</span>
        </div>
        <div className="flex flex-col gap-2">
          {PAINT_PALETTES.map((pal) => {
            const active =
              project.customFrame.mode === 'paint' &&
              project.customFrame.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() =>
                  onUpdateCustomFrame({ mode: 'paint', paletteId: pal.id })
                }
                className={`min-h-[44px] px-3 rounded-xl border flex items-center justify-between transition-colors ${
                  active
                    ? 'border-sage-600 bg-sage-50'
                    : 'border-wheat bg-paper hover:border-sage-200'
                }`}
              >
                <span className="text-xs font-bold text-ink">{pal.name}</span>
                <div className="flex items-center gap-1">
                  {pal.colors.map((c) => (
                    <span
                      key={c}
                      style={{ backgroundColor: c }}
                      className="w-5 h-5 rounded-full border border-paper shadow-xs"
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fine-tuning Sliders */}
      <div className="flex flex-col gap-3.5 pt-2 border-t border-linen">
        {project.customFrame.mode !== 'imported' && (
          <>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="shape-scale" className="font-bold text-ink">
                  Ukuran Area Foto
                </label>
                <span className="text-ink-soft font-semibold tabular-nums">
                  {Math.round(project.customFrame.shapeScale * 100)}%
                </span>
              </div>
              <input
                id="shape-scale"
                type="range"
                min="0.48"
                max="0.86"
                step="0.01"
                value={project.customFrame.shapeScale}
                onChange={(e) =>
                  onUpdateCustomFrame({ shapeScale: parseFloat(e.target.value) })
                }
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="shape-y" className="font-bold text-ink">
                  Geser Vertikal Area Foto
                </label>
                <span className="text-ink-soft font-semibold tabular-nums">
                  {Math.round(project.customFrame.shapeYOffset * 100)}
                </span>
              </div>
              <input
                id="shape-y"
                type="range"
                min="-0.15"
                max="0.15"
                step="0.01"
                value={project.customFrame.shapeYOffset}
                onChange={(e) =>
                  onUpdateCustomFrame({ shapeYOffset: parseFloat(e.target.value) })
                }
                className="studio-slider"
              />
            </div>
          </>
        )}

        {project.customFrame.mode !== 'imported' && (
          <>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="ring-width" className="font-bold text-ink">
                  Tebal Garis Bingkai
                </label>
                <span className="text-ink-soft font-semibold tabular-nums">
                  {project.customFrame.ringThickness} px
                </span>
              </div>
              <input
                id="ring-width"
                type="range"
                min="0"
                max="24"
                step="1"
                value={project.customFrame.ringThickness}
                onChange={(e) =>
                  onUpdateCustomFrame({
                    ringThickness: parseInt(e.target.value, 10),
                  })
                }
                className="studio-slider"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateCustomFrame({ showDots: !project.customFrame.showDots })
              }
              className="min-h-[42px] px-3.5 rounded-xl border border-wheat bg-paper flex items-center justify-between text-xs font-bold text-ink hover:bg-sand/60 transition-colors"
            >
              <span>Gaya Garis Putus-Putus Lucu</span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  project.customFrame.showDots
                    ? 'bg-sage-100 text-sage-700'
                    : 'bg-sand text-ink-soft'
                }`}
              >
                {project.customFrame.showDots ? 'Aktif' : 'Polos'}
              </span>
            </button>
          </>
        )}

        {(project.photoMode === 'background' || project.customFrame.mode === 'imported') && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="frame-opacity" className="font-bold text-ink">
                Ketebalan / Opasitas Frame
              </label>
              <span className="text-ink-soft font-semibold tabular-nums">
                {Math.round(project.customFrame.overlayOpacity * 100)}%
              </span>
            </div>
            <input
              id="frame-opacity"
              type="range"
              min="0.45"
              max="1"
              step="0.02"
              value={project.customFrame.overlayOpacity}
              onChange={(e) =>
                onUpdateCustomFrame({ overlayOpacity: parseFloat(e.target.value) })
              }
              className="studio-slider"
            />
          </div>
        )}
      </div>
    </div>
  );
};
