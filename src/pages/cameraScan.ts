import { element } from '../dom';
import { showError } from '../notifications';
import { isCameraAvailable, scanQRCode } from '../qrScanner';
import { setScanAvailable, setScannerStatus, showScanner } from './decryptView';
import { checkScannedLink, type HalfHandlers } from './scannedLink';

const CAMERA_ERRORS: Record<string, string> = {
  NotAllowedError: "Camera access was blocked. Allow camera access in your browser's settings, or use your phone's camera app.",
  NotFoundError: 'No camera was found on this device.',
  NotReadableError: 'The camera is being used by another app. Close it and try again.',
};

let activeScan: AbortController | null = null;

function acceptScannedText(text: string, handlers: HalfHandlers): boolean {
  const result = checkScannedLink(text, handlers.current());
  if ('problem' in result) {
    setScannerStatus(result.problem);
    return false;
  }
  handlers.receive(result.halves);
  return true;
}

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  return CAMERA_ERRORS[name] ?? "The camera could not be started. Please use your phone's camera app instead.";
}

async function startScan(handlers: HalfHandlers): Promise<void> {
  if (activeScan) return;
  const scan = new AbortController();
  activeScan = scan;
  showScanner(true);
  try {
    await scanQRCode(element<HTMLVideoElement>('scannerVideo'), (text) => acceptScannedText(text, handlers), scan.signal);
  } catch (error) {
    if (!scan.signal.aborted) {
      console.error('Camera scan failed:', error);
      showError(cameraErrorMessage(error));
    }
  } finally {
    activeScan = null;
    showScanner(false);
  }
}

const stopScan = (): void => activeScan?.abort();

export function initCameraScan(handlers: HalfHandlers): void {
  setScanAvailable(isCameraAvailable());
  document.querySelectorAll('[data-action="scan"]').forEach((button) => {
    button.addEventListener('click', () => void startScan(handlers));
  });
  document.querySelectorAll('[data-action="cancel-scan"]').forEach((button) => button.addEventListener('click', stopScan));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopScan();
  });
}
