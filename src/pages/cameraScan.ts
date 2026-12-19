import { element } from '../dom';
import { readHalvesFromLink } from '../links';
import { showError } from '../notifications';
import { isCameraAvailable, scanQRCode } from '../qrScanner';
import { addsMissingHalf, hasAnyHalf, type Halves } from '../secrets';
import { setScanAvailable, setScannerStatus, showScanner } from './decryptView';

export interface CameraScanHandlers {
  current: () => Halves;
  receive: (received: Halves) => void;
}

const NOT_A_DOCUMENT = 'This QR code does not belong to a Secret Sharer document. Please scan the QR code on the document.';
const SAME_PART = 'This part was already scanned. Please scan the QR code on the other part of the document.';

const CAMERA_ERRORS: Record<string, string> = {
  NotAllowedError: "Camera access was blocked. Allow camera access in your browser's settings, or use your phone's camera app.",
  NotFoundError: 'No camera was found on this device.',
  NotReadableError: 'The camera is being used by another app. Close it and try again.',
};

let activeScan: AbortController | null = null;

function readScannedHalves(text: string): Halves | null {
  try {
    return readHalvesFromLink(text);
  } catch {
    return null;
  }
}

function rejectScan(message: string): false {
  setScannerStatus(message);
  return false;
}

function acceptScannedText(text: string, handlers: CameraScanHandlers): boolean {
  const received = readScannedHalves(text);
  if (!received || !hasAnyHalf(received)) return rejectScan(NOT_A_DOCUMENT);
  if (!addsMissingHalf(handlers.current(), received)) return rejectScan(SAME_PART);
  handlers.receive(received);
  return true;
}

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  return CAMERA_ERRORS[name] ?? "The camera could not be started. Please use your phone's camera app instead.";
}

async function startScan(handlers: CameraScanHandlers): Promise<void> {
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

export function initCameraScan(handlers: CameraScanHandlers): void {
  setScanAvailable(isCameraAvailable());
  document.querySelectorAll('[data-action="scan"]').forEach((button) => {
    button.addEventListener('click', () => void startScan(handlers));
  });
  document.querySelectorAll('[data-action="cancel-scan"]').forEach((button) => button.addEventListener('click', stopScan));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopScan();
  });
}
