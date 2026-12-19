import { ensureBrowserSupport } from '../browserCompat';
import { debounce, element } from '../dom';
import { buildHalfURL, websiteURL } from '../links';
import { showError, showWarning } from '../notifications';
import { downloadPart, type Part } from '../pdf';
import { createQRCode, MAX_QR_CODE_BYTES, renderQRCode, type QRCode } from '../qrcode';
import { encryptedDataLength, encryptSecrets } from '../secrets';
import { generateSecurityCode } from '../securityCode';
import { clearExpiredHalves } from '../storage';

interface PrintableDocuments {
  qrCodes: Record<Part, QRCode>;
  securityCode: string;
  websiteURL: string;
}

const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1', '[::1]'];
const CAPACITY_DEBOUNCE_MS = 250;

let documents: PrintableDocuments | null = null;

document.addEventListener('DOMContentLoaded', () => {
  if (ensureBrowserSupport()) initEncryptPage();
});

function initEncryptPage(): void {
  clearExpiredHalves();
  const secretsInput = element<HTMLTextAreaElement>('secrets');
  secretsInput.addEventListener('input', debounce(() => updateCapacity(secretsInput.value), CAPACITY_DEBOUNCE_MS));
  element('generateBtn').addEventListener('click', () => generate(secretsInput));
  document.querySelectorAll<HTMLElement>('[data-download-part]').forEach((button) => {
    button.addEventListener('click', () => download(Number(button.dataset.downloadPart) as Part));
  });
}

async function capacityUsage(secrets: string): Promise<number> {
  const dataLength = await encryptedDataLength(secrets);
  return buildHalfURL('data', new Uint8Array(dataLength)).length / MAX_QR_CODE_BYTES;
}

function capacityMessage(usage: number): string {
  if (usage > 1) return `Too long: about ${Math.ceil((usage - 1) * 100)}% more than fits. Please shorten your text.`;
  return `Uses ${Math.ceil(usage * 100)}% of the space available in a QR code.`;
}

async function updateCapacity(secrets: string): Promise<void> {
  const label = element('capacity');
  const usage = secrets.trim() ? await capacityUsage(secrets) : 0;
  label.textContent = usage > 0 ? capacityMessage(usage) : '';
  label.classList.toggle('text-red-600', usage > 1);
}

async function createDocuments(secrets: string): Promise<PrintableDocuments> {
  const securityCode = generateSecurityCode();
  const halves = await encryptSecrets(secrets, securityCode);
  return {
    qrCodes: { 1: createQRCode(buildHalfURL('data', halves.data)), 2: createQRCode(buildHalfURL('key', halves.key)) },
    securityCode,
    websiteURL: websiteURL(),
  };
}

function showDocuments({ qrCodes, securityCode }: PrintableDocuments): void {
  renderQRCode(element('qrCode1Preview'), qrCodes[1], 'QR code for part 1');
  renderQRCode(element('qrCode2Preview'), qrCodes[2], 'QR code for part 2');
  element('securityCodeDisplay').textContent = securityCode;
  const container = element('qrCodesContainer');
  container.classList.remove('hidden');
  container.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setLoading(button: HTMLButtonElement, isLoading: boolean): void {
  button.textContent = isLoading ? 'Generating...' : 'Generate QR Codes';
  button.disabled = isLoading;
}

function warnIfLocal(): void {
  if (!LOCAL_HOSTNAMES.includes(window.location.hostname)) return;
  showWarning(
    `These QR codes link to ${window.location.host}, which only works on this computer. ` +
      'Use the published website to create documents for printing.'
  );
}

async function generate(secretsInput: HTMLTextAreaElement): Promise<void> {
  const secrets = secretsInput.value.trim();
  if (!secrets) return showError('Please enter some secrets to encrypt');
  if ((await capacityUsage(secrets)) > 1) return showError('Your text is too long to fit into a QR code. Please shorten it.');

  const button = element<HTMLButtonElement>('generateBtn');
  setLoading(button, true);
  try {
    documents = await createDocuments(secrets);
    secretsInput.value = '';
    await updateCapacity('');
    showDocuments(documents);
    warnIfLocal();
  } catch (error) {
    console.error('Error generating QR codes:', error);
    showError('An error occurred while generating QR codes. Please try again.');
  } finally {
    setLoading(button, false);
  }
}

function download(part: Part): void {
  if (!documents) return showError('Please generate QR codes first');
  downloadPart({
    part,
    qrCode: documents.qrCodes[part],
    securityCode: documents.securityCode,
    websiteURL: documents.websiteURL,
  });
}
