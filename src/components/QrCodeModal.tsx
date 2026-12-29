import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { Camera, CheckCircle2, QrCode, Upload, X, AlertCircle } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Driver, Language } from '../types';
import { formatQueueNo } from '../utils/queueAlgorithm';

interface QrCodeModalProps {
  mode: 'view' | 'scan';
  driver?: Driver | null;
  drivers: Driver[];
  standName: string;
  language: Language;
  onClose: () => void;
  onVerifiedDriver?: (driver: Driver) => void;
}

export const QrCodeModal: React.FC<QrCodeModalProps> = ({
  mode,
  driver,
  drivers,
  standName,
  language,
  onClose,
  onVerifiedDriver,
}) => {
  const t = TRANSLATIONS[language];
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [manualToken, setManualToken] = useState('');
  const [scanResult, setScanResult] = useState<Driver | null>(null);
  const [scanError, setScanError] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (mode === 'view' && driver) {
      const payload = JSON.stringify({
        token: driver.qrToken,
        driverId: driver.id,
        q: driver.queueNumber,
        plate: driver.vehiclePlate,
      });
      QRCode.toDataURL(payload, {
        width: 280,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      })
        .then(setQrDataUrl)
        .catch(() => setScanError('Failed to render QR code.'));
    }
  }, [mode, driver]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const matchQrPayload = (raw: string) => {
    setScanError('');
    const trimmed = raw.trim();
    if (!trimmed) {
      setScanError('Please enter or scan a valid QR token.');
      return;
    }

    let token = trimmed;
    try {
      const parsed = JSON.parse(trimmed) as { token?: string };
      if (parsed.token) token = parsed.token;
    } catch {
      // plain token string
    }

    const found = drivers.find(
      (d) =>
        d.qrToken.toLowerCase() === token.toLowerCase() ||
        d.vehiclePlate.toLowerCase() === token.toLowerCase() ||
        formatQueueNo(d.queueNumber) === token
    );

    if (!found) {
      setScanResult(null);
      setScanError(`No driver matched "${token}" at ${standName}.`);
      return;
    }

    setScanResult(found);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      setCameraActive(false);
    }
  };

  const startCamera = async () => {
    setScanError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const tick = () => {
        if (!streamRef.current || !videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height);
            if (code?.data) {
              matchQrPayload(code.data);
              return;
            }
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch {
      setCameraActive(false);
      setScanError('Camera unavailable in this browser. Upload a QR image or enter the driver token below.');
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded?.data) {
          matchQrPayload(decoded.data);
        } else {
          setScanError('No QR code detected inside the uploaded image.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'view' ? t.modals.qrViewTitle : t.modals.qrScanTitle}
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-amber-600" />
            <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              {mode === 'view' ? t.modals.qrViewTitle : t.modals.qrScanTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {mode === 'view' && driver ? (
            <div className="text-center">
              <div className="inline-flex p-3 bg-white border border-slate-200 rounded-xl mb-4">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${driver.fullName}`}
                    className="w-56 h-56"
                  />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-sm text-slate-400">
                    ...
                  </div>
                )}
              </div>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {t.common.queueNo} {formatQueueNo(driver.queueNumber)}
              </p>
              <p className="text-base font-semibold text-slate-800 dark:text-slate-200 mt-1">
                {driver.fullName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
                {driver.vehiclePlate} · {standName}
              </p>
              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                {t.modals.verificationToken}: <span className="font-mono text-slate-900 dark:text-slate-200">{driver.qrToken}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative aspect-video bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                <video
                  ref={videoRef}
                  className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                  playsInline
                  muted
                />
                <canvas ref={canvasRef} className="hidden" />
                {!cameraActive && (
                  <div className="text-center p-4">
                    <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.modals.cameraPrompt}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  <Camera className="w-4 h-4" />
                  {t.actions.useCamera}
                </button>
                <label className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  {t.actions.uploadImage}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleImageUpload}
                  />
                </label>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  matchQrPayload(manualToken);
                }}
                className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800"
              >
                <label
                  htmlFor="qr-token-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.modals.orEnterToken}
                </label>
                <div className="flex gap-2">
                  <input
                    id="qr-token-input"
                    type="text"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    placeholder="TUK-COL-02-..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    {t.actions.verify}
                  </button>
                </div>
              </form>

              {scanError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{scanError}</span>
                </div>
              )}

              {scanResult && (
                <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    {t.modals.verifiedSuccess}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      #{formatQueueNo(scanResult.queueNumber)} {scanResult.fullName}
                    </span>
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                      {scanResult.vehiclePlate}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {t.status[scanResult.status]} · {t.common.ridesToday}: {scanResult.completedRidesToday} · {t.common.recovery}: {scanResult.pendingRecoveryCount}
                  </p>
                  {onVerifiedDriver && (
                    <button
                      type="button"
                      onClick={() => {
                        onVerifiedDriver(scanResult);
                        onClose();
                      }}
                      className="w-full mt-2 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
                    >
                      {t.actions.confirmUseDriver}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
