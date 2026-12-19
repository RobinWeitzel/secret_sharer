import { element } from '../dom';

export type Step = 'scan-first' | 'scan-second' | 'enter-code' | 'decrypting' | 'revealed' | 'cleared' | 'invalid-link';

const PROGRESS: Record<Step, number> = {
  'scan-first': 1,
  'invalid-link': 1,
  'scan-second': 2,
  'enter-code': 3,
  decrypting: 3,
  revealed: 4,
  cleared: 4,
};

const COPY_LABEL = 'Copy to Clipboard';
const SCANNER_HINT = 'Point the camera at the QR code on the document.';
const COPIED_FEEDBACK_MS = 2000;

let currentStep: Step = 'scan-first';

function progressState(index: number, position: number): string {
  if (index < position) return 'complete';
  return index === position ? 'active' : 'pending';
}

export function showStep(step: Step): void {
  currentStep = step;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach((section) => {
    section.classList.toggle('hidden', section.dataset.step !== step);
  });
  document.querySelectorAll<HTMLElement>('[data-progress]').forEach((indicator) => {
    indicator.dataset.state = progressState(Number(indicator.dataset.progress), PROGRESS[step]);
  });
}

export function showCodeError(message: string | null): void {
  const error = element('codeError');
  error.textContent = message ?? '';
  error.classList.toggle('hidden', !message);
}

export function showSecrets(secrets: string): void {
  element('secretsDisplay').textContent = secrets;
  showStep('revealed');
}

export function hideSecrets(): void {
  const display = element('secretsDisplay');
  if (!display.textContent) return;
  display.textContent = '';
  showStep('cleared');
}

export function resetCodeInput(): void {
  element<HTMLInputElement>('securityCodeInput').value = '';
  showCodeError(null);
}

export function showCopied(): void {
  const label = element('copyLabel');
  label.textContent = 'Copied!';
  setTimeout(() => (label.textContent = COPY_LABEL), COPIED_FEEDBACK_MS);
}

export function setScanAvailable(available: boolean): void {
  document.querySelectorAll('[data-scan-option]').forEach((option) => option.classList.toggle('hidden', !available));
}

export function setScannerStatus(message: string): void {
  element('scannerStatus').textContent = message;
}

export function showScanner(visible: boolean): void {
  element('scanner').classList.toggle('hidden', !visible);
  if (visible) {
    document.querySelectorAll('[data-step]').forEach((section) => section.classList.add('hidden'));
    setScannerStatus(SCANNER_HINT);
  } else {
    showStep(currentStep);
  }
}

export function showOfflineMode(): void {
  document.querySelectorAll('[data-online-only]').forEach((section) => section.classList.add('hidden'));
  document.querySelectorAll('[data-offline-only]').forEach((section) => section.classList.remove('hidden'));
}
