import { ensureBrowserSupport } from '../browserCompat';
import { element } from '../dom';
import { takeHalvesFromLocation } from '../links';
import { showError } from '../notifications';
import { decryptSecrets, isComplete, mergeHalves, type Halves } from '../secrets';
import { SECURITY_CODE_LENGTH } from '../securityCode';
import { clearHalves, loadHalves, saveHalves } from '../storage';
import { resetCodeInput, showCodeError, showCopied, showSecrets, showStep, type Step } from './decryptView';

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
  window.addEventListener('hashchange', receiveHalves);
  receiveHalves();
}

function nextStep({ data, key }: Halves): Step {
  if (data && key) return 'enter-code';
  return data || key ? 'scan-second' : 'scan-first';
}

function receiveHalves(): void {
  try {
    halves = mergeHalves(loadHalves(), halves, takeHalvesFromLocation());
    if (halves.data || halves.key) saveHalves(halves);
    showStep(nextStep(halves));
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
