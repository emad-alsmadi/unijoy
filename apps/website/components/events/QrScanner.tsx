'use client';

import { useEffect, useRef, useState } from 'react';
import { Flashlight, FlashlightOff, Loader2 } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

/**
 * Live QR scanner for the phone camera.
 *
 * - Uses the browser's native BarcodeDetector when it supports QR (Chrome on Android),
 *   otherwise falls back to jsQR (Safari / iOS, Firefox), loaded only when needed.
 * - Calls `onDetect(text)` for each new QR; the same text is ignored for `repeatDelayMs`
 *   so one ticket held in front of the camera is not submitted again and again.
 * - While `paused` (e.g. a check-in request is in flight) frames are not decoded.
 * - The camera is released when the component unmounts.
 */

type ScannerError = 'insecure' | 'unsupported' | 'denied' | 'nocamera' | 'failed';

// Minimal typing for the Shape Detection API (not in TypeScript's DOM lib yet).
type DetectedBarcode = { rawValue: string };
type BarcodeDetectorLike = { detect(source: CanvasImageSource): Promise<DetectedBarcode[]> };
type BarcodeDetectorCtor = {
  new (options?: { formats: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
};

const SCAN_INTERVAL_MS = 180;
const MAX_DECODE_WIDTH = 640; // downscale frames for jsQR: faster, still reliable for tickets

export default function QrScanner({
  onDetect,
  paused = false,
  repeatDelayMs = 3000,
}: {
  onDetect: (text: string) => void;
  paused?: boolean;
  repeatDelayMs?: number;
}) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const pausedRef = useRef(paused);
  const onDetectRef = useRef(onDetect);
  const [error, setError] = useState<ScannerError | null>(null);
  const [starting, setStarting] = useState(true);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  pausedRef.current = paused;
  onDetectRef.current = onDetect;

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stream: MediaStream | null = null;
    let last = { text: '', at: 0 };

    const emit = (text: string) => {
      const now = Date.now();
      if (text === last.text && now - last.at < repeatDelayMs) return;
      last = { text, at: now };
      onDetectRef.current(text);
    };

    async function start() {
      if (typeof window === 'undefined') return;
      if (!window.isSecureContext) return setError('insecure');
      if (!navigator.mediaDevices?.getUserMedia) return setError('unsupported');

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch (err) {
        const name = (err as DOMException)?.name;
        setError(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'denied'
            : name === 'NotFoundError' || name === 'OverconstrainedError'
              ? 'nocamera'
              : 'failed',
        );
        setStarting(false);
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }

      const video = videoRef.current!;
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true'); // iOS: no fullscreen takeover
      video.muted = true;
      try {
        await video.play();
      } catch {
        /* autoplay can reject; frames still arrive once playing */
      }

      const track = stream.getVideoTracks()[0];
      trackRef.current = track;
      const caps = (track.getCapabilities?.() || {}) as MediaTrackCapabilities & { torch?: boolean };
      setTorchSupported(Boolean(caps.torch));
      setStarting(false);

      // Pick a decoder: native when it supports QR, otherwise jsQR.
      let detector: BarcodeDetectorLike | null = null;
      const Native = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
      if (Native) {
        try {
          const formats = (await Native.getSupportedFormats?.()) ?? ['qr_code'];
          if (formats.includes('qr_code')) detector = new Native({ formats: ['qr_code'] });
        } catch {
          detector = null;
        }
      }
      const jsQR = detector ? null : (await import('jsqr')).default;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      const tick = async () => {
        if (cancelled) return;
        try {
          if (!pausedRef.current && video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
            if (detector) {
              const found = await detector.detect(video);
              if (found[0]?.rawValue) emit(found[0].rawValue);
            } else if (jsQR && ctx) {
              const scale = Math.min(1, MAX_DECODE_WIDTH / video.videoWidth);
              canvas.width = Math.round(video.videoWidth * scale);
              canvas.height = Math.round(video.videoHeight * scale);
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const result = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' });
              if (result?.data) emit(result.data);
            }
          }
        } catch {
          /* a single bad frame must not stop scanning */
        }
        if (!cancelled) timer = setTimeout(tick, SCAN_INTERVAL_MS);
      };
      tick();
    }

    start();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((tr) => tr.stop());
      trackRef.current = null;
    };
  }, [repeatDelayMs]);

  const toggleTorch = async () => {
    const track = trackRef.current;
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torchOn } as MediaTrackConstraintSet] });
      setTorchOn(!torchOn);
    } catch {
      setTorchSupported(false);
    }
  };

  if (error) {
    const messages: Record<ScannerError, string> = {
      insecure: t('qrScanner.insecure', 'The camera only works on a secure (https) page.'),
      unsupported: t('qrScanner.unsupported', 'This browser cannot use the camera. Type the code instead.'),
      denied: t(
        'qrScanner.denied',
        'Camera access was blocked. Allow the camera for this site in your browser settings, then try again.',
      ),
      nocamera: t('qrScanner.noCamera', 'No camera was found on this device.'),
      failed: t('qrScanner.failed', 'The camera could not be started. Type the code instead.'),
    };
    return (
      <div role='alert' className='rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 p-4 text-sm text-red-800 dark:text-red-300'>
        {messages[error]}
      </div>
    );
  }

  return (
    <div className='relative overflow-hidden rounded-2xl bg-black'>
      <video
        ref={videoRef}
        className='aspect-[4/3] w-full object-cover'
        playsInline
        muted
        aria-label={t('qrScanner.videoLabel', 'Camera preview for scanning ticket QR codes')}
      />

      {/* Aiming frame */}
      <div className='pointer-events-none absolute inset-0 flex items-center justify-center' aria-hidden>
        <div
          className={`h-3/5 aspect-square rounded-2xl border-4 transition-colors ${
            paused ? 'border-amber-300/90 dark:border-amber-500/30' : 'border-white/90'
          } shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]`}
        />
      </div>

      {starting && (
        <div className='absolute inset-0 flex items-center justify-center gap-2 text-white'>
          <Loader2 className='h-5 w-5 animate-spin' aria-hidden />
          {t('qrScanner.starting', 'Starting camera…')}
        </div>
      )}

      <p className='absolute inset-x-0 bottom-0 bg-black/50 px-4 py-2 text-center text-sm text-white'>
        {paused ? t('qrScanner.checking', 'Checking ticket…') : t('qrScanner.aim', 'Point the camera at the ticket QR code')}
      </p>

      {torchSupported && (
        <button
          type='button'
          onClick={toggleTorch}
          className='absolute end-3 top-3 rounded-full bg-black/60 p-2.5 text-white hover:bg-black/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-white'
          aria-pressed={torchOn}
          aria-label={torchOn ? t('qrScanner.torchOff', 'Turn flashlight off') : t('qrScanner.torchOn', 'Turn flashlight on')}
        >
          {torchOn ? <FlashlightOff className='h-5 w-5' aria-hidden /> : <Flashlight className='h-5 w-5' aria-hidden />}
        </button>
      )}
    </div>
  );
}
