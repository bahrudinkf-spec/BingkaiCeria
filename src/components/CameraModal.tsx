import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, RotateCcw, X } from 'lucide-react';

interface CameraModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  open,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedUrl(null);
      setErrorMsg(null);
      return;
    }
    if (capturedUrl) return;

    let cancelled = false;
    const startCamera = async () => {
      setLoading(true);
      setErrorMsg(null);
      stopStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setLoading(false);
        setErrorMsg('Browser ini belum mendukung akses kamera. Silakan pilih foto dari galeri.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 1280 },
            height: { ideal: 1280 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof DOMException && err.name === 'NotAllowedError'
              ? 'Izin kamera ditolak. Izinkan akses kamera di browser atau pilih foto dari galeri.'
              : 'Kamera tidak ditemukan atau sedang dipakai aplikasi lain.';
          setErrorMsg(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facingMode, capturedUrl]);

  if (!open) return null;

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const maxSide = 1280;
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopStream();
    setCapturedUrl(dataUrl);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ambil Foto dari Kamera"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2f2738]/45 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl bg-paper shadow-[0_8px_0_rgba(47,39,56,0.16)] border-2 border-wheat overflow-hidden flex flex-col animate-sheet-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-linen">
          <h2 className="font-display text-lg font-bold text-ink">
            Ambil Foto Kamera
          </h2>
          <button
            type="button"
            aria-label="Tutup kamera"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-ink-soft hover:bg-sand transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-sand aspect-[3/4] max-h-[60vh] flex items-center justify-center overflow-hidden">
          {errorMsg ? (
            <div className="p-6 text-center flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-apricot-50 border border-apricot-200 flex items-center justify-center text-apricot-600">
                <Camera className="w-7 h-7" />
              </div>
              <p className="text-sm text-ink-soft max-w-xs leading-relaxed">
                {errorMsg}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 px-5 py-2.5 rounded-xl bg-sage-600 text-paper text-sm font-bold hover:bg-sage-700 transition-colors"
              >
                Kembali ke Editor
              </button>
            </div>
          ) : capturedUrl ? (
            <img
              src={capturedUrl}
              alt="Hasil jepretan kamera"
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`w-full h-full object-cover ${
                  facingMode === 'user' ? '-scale-x-100' : ''
                }`}
              />
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-sand/85">
                  <span className="text-sm font-semibold text-ink">
                    Membuka kamera...
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {!errorMsg && (
          <div className="px-5 py-4 bg-paper border-t border-linen flex items-center justify-center gap-4">
            {capturedUrl ? (
              <>
                <button
                  type="button"
                  onClick={() => setCapturedUrl(null)}
                  className="min-h-[46px] px-5 rounded-xl border border-wheat bg-cream-bg text-ink font-bold text-sm inline-flex items-center gap-2 hover:bg-sand transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Ulangi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCapture(capturedUrl);
                    onClose();
                  }}
                  className="min-h-[46px] px-6 rounded-xl bg-sage-600 text-paper font-bold text-sm inline-flex items-center gap-2 hover:bg-sage-700 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  Pakai Foto
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  aria-label="Ganti kamera depan atau belakang"
                  onClick={() =>
                    setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))
                  }
                  className="min-h-[48px] min-w-[48px] rounded-full border border-wheat bg-cream-bg text-ink flex items-center justify-center hover:bg-sand transition-colors"
                >
                  <RefreshCw className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Ambil gambar"
                  disabled={loading}
                  onClick={handleSnap}
                  className="w-16 h-16 rounded-full bg-sage-600 text-paper flex items-center justify-center shadow-lg shadow-sage-700/20 ring-4 ring-sage-100 hover:bg-sage-700 active:scale-95 transition disabled:opacity-50"
                >
                  <Camera className="w-7 h-7" />
                </button>
                <div className="min-w-[48px]" aria-hidden="true" />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
