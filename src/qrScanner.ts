const SCAN_INTERVAL_MS = 200;

const CAMERA_CONSTRAINTS: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
};

type Decoder = typeof import('jsqr').default;

export const isCameraAvailable = (): boolean => Boolean(navigator.mediaDevices?.getUserMedia);

function decodeFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement, decode: Decoder): string | null {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context || !video.videoWidth) return null;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  context.drawImage(video, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  return decode(data, width, height, { inversionAttempts: 'dontInvert' })?.data ?? null;
}

function scanFrames(
  video: HTMLVideoElement,
  decode: Decoder,
  accept: (text: string) => boolean,
  signal: AbortSignal
): Promise<void> {
  const canvas = document.createElement('canvas');
  return new Promise((resolve, reject) => {
    const scan = () => {
      if (signal.aborted) return reject(signal.reason);
      const text = decodeFrame(video, canvas, decode);
      if (text !== null && accept(text)) return resolve();
      setTimeout(scan, SCAN_INTERVAL_MS);
    };
    scan();
  });
}

export async function scanQRCode(
  video: HTMLVideoElement,
  accept: (text: string) => boolean,
  signal: AbortSignal
): Promise<void> {
  const stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
  try {
    const { default: decode } = await import('jsqr');
    video.srcObject = stream;
    await video.play();
    await scanFrames(video, decode, accept, signal);
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  }
}
