import { ensureBrowserSupport } from '../browserCompat';
import { element } from '../dom';
import { takeHalvesFromLocation } from '../links';
import { showError } from '../notifications';
import { decryptSecrets, hasAnyHalf, isComplete, mergeHalves, type Halves } from '../secrets';
import { SECURITY_CODE_LENGTH } from '../securityCode';
import { clearHalves, loadHalves, saveHalves } from '../storage';
import { initCameraScan } from './cameraScan';
import { initLinkInput } from './linkInput';
import { hideSecrets, resetCodeInput, showOfflineMode, showCodeError, showCopied, showSecrets, showStep, type Step } from './decryptView';

const WRONG_CODE_MESSAGE =
  'That security code did not work. Please check it carefully - upper and lower case letters matter - and try again. ' +
  'If you are sure the code is right, the two QR codes may come from different documents: start over and scan them again.';

let halves: Halves = {};

document.addEventListener('DOMContentLoaded', () => {
  if (ensureBrowserSupport()) initDecryptPage();
});

function initDecryptPage(): void {
  element('decryptForm').addEventListener('submit', (event) => {
    event.preventDefault();
    void unlock();
  });
  document.querySelectorAll('[data-action="start-over"]').forEach((button) => button.addEventListener('click', startOver));
  element('copyBtn').addEventListener('click', copySecrets);
  document.querySelectorAll('[data-action="hide-secrets"]').forEach((button) => button.addEventListener('click', hideSecrets));
  window.addEventListener('pagehide', hideSecrets);
  if (import.meta.env.MODE === 'offline') showOfflineMode();
  const handlers = { current: () => halves, receive };
  initCameraScan(handlers);
  initLinkInput(handlers);
  window.addEventListener('hashchange', receiveFromLocation);
  receiveFromLocation();
}

function nextStep({ data, key }: Halves): Step {
  if (data && key) return 'enter-code';
  return data || key ? 'scan-second' : 'scan-first';
}

function receive(received: Halves): void {
  halves = mergeHalves(loadHalves(), halves, received);
  if (hasAnyHalf(halves)) saveHalves(halves);
  showStep(nextStep(halves));
}

function receiveFromLocation(): void {
  try {
    receive(takeHalvesFromLocation());
  } catch (error) {
    console.error('Could not read the scanned link:', error);
    showStep('invalid-link');
  }
}

async function unlock(): Promise<void> {
  const code = element<HTMLInputElement>('securityCodeInput').value.trim();
  if (!isComplete(halves)) return showStep(nextStep(halves));
  if (code.length !== SECURITY_CODE_LENGTH) {
    return showCodeError(`The security code has ${SECURITY_CODE_LENGTH} characters. Please check it and try again.`);
  }

  showCodeError(null);
  showStep('decrypting');
  try {
    const secrets = await decryptSecrets(halves, code);
    clearHalves();
    halves = {};
    resetCodeInput();
    showSecrets(secrets);
  } catch (error) {
    console.error('Decryption failed:', error);
    showStep('enter-code');
    showCodeError(WRONG_CODE_MESSAGE);
  }
}

function startOver(): void {
  clearHalves();
  halves = {};
  resetCodeInput();
  showStep('scan-first');
}

async function copySecrets(): Promise<void> {
  try {
    await navigator.clipboard.writeText(element('secretsDisplay').textContent ?? '');
    showCopied();
  } catch (error) {
    console.error('Failed to copy:', error);
    showError('Failed to copy to clipboard');
  }
}
