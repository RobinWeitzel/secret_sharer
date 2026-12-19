import { element } from '../dom';

export type Step = 'scan-first' | 'scan-second' | 'enter-code' | 'decrypting' | 'revealed' | 'invalid-link';

const PROGRESS: Record<Step, number> = {
  'scan-first': 1,
  'invalid-link': 1,
  'scan-second': 2,
  'enter-code': 3,
  decrypting: 3,
  revealed: 4,
};

const COPY_LABEL = 'Copy to Clipboard';
const COPIED_FEEDBACK_MS = 2000;

function progressState(index: number, position: number): string {
  if (index < position) return 'complete';
  return index === position ? 'active' : 'pending';
}

export function showStep(step: Step): void {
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

export function resetCodeInput(): void {
  element<HTMLInputElement>('securityCodeInput').value = '';
  showCodeError(null);
}

export function showCopied(): void {
  const label = element('copyLabel');
  label.textContent = 'Copied!';
  setTimeout(() => (label.textContent = COPY_LABEL), COPIED_FEEDBACK_MS);
}
