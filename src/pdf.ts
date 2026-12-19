import { jsPDF } from 'jspdf';
import { BASE_KEY_LENGTH, CURRENT_FORMAT, IV_LENGTH, SALT_LENGTH, TAG_LENGTH } from './crypto';
import { darkModuleRuns, QUIET_ZONE_MODULES, totalModules, type QRCode } from './qrcode';

export type Part = 1 | 2;

export interface PrintablePart {
  part: Part;
  qrCode: QRCode;
  securityCode: string;
  websiteURL: string;
}

const MARGIN = 20;
const QR_SIZE_MM = 80;
const SEAM_OVERLAP_MM = 0.02;
const CODE_BOX_HEIGHT = 20;
const LOCATION_BOX_HEIGHT = 15;
const CODE_BOX_FILL = [255, 250, 205] as const;
const CODE_BOX_BORDER = [200, 180, 100] as const;
const NOTE_GRAY = 100;
const SOURCE_CODE_URL = 'https://github.com/robinweitzel/secret_sharer';

const INSTRUCTIONS = [
  '1. Open your phone camera and point it at the QR code above',
  '2. Tap the notification to open the website',
  '3. The website will ask you to scan the second QR code',
  '4. Get the other part of this document and scan its QR code',
  '    If your camera does not bring you back to the website, tap "Scan with this page instead" there',
  '5. Enter the security code shown above when prompted',
  '6. The information will be displayed on the screen',
];

function recoveryDetails(): string {
  const { version, hash, iterations, stretchedCodeBits, info } = CURRENT_FORMAT;
  const hashName = hash.replace('-', '');
  return (
    `Recovery details (format v${version}), in case the website is unavailable: Part 1 links to ...#d=<data>, ` +
    `Part 2 to ...#k=<key>, both base64url without padding. key: ${BASE_KEY_LENGTH} random bytes. ` +
    `data: version byte 0x0${version} | ${SALT_LENGTH}-byte salt | ${IV_LENGTH}-byte IV | AES-256-GCM ciphertext with ` +
    `${TAG_LENGTH}-byte tag; version byte and salt are the additional authenticated data. ` +
    `AES key = HKDF-${hashName}(input key material = key, salt = PBKDF2-HMAC-${hashName}(security code as UTF-8, salt, ` +
    `${iterations} iterations, ${stretchedCodeBits / 8} bytes), info = "${info}"). ` +
    `The decrypted bytes are raw DEFLATE-compressed UTF-8 text. Source code: ${SOURCE_CODE_URL}`
  );
}

const pageWidth = (pdf: jsPDF): number => pdf.internal.pageSize.getWidth();

const contentWidth = (pdf: jsPDF): number => pageWidth(pdf) - 2 * MARGIN;

const lineHeight = (pdf: jsPDF, fontSize: number): number =>
  (fontSize * pdf.getLineHeightFactor()) / pdf.internal.scaleFactor;

function writeCentered(pdf: jsPDF, text: string, y: number, fontSize: number, font = 'helvetica'): number {
  pdf.setFontSize(fontSize);
  pdf.setFont(font, 'bold');
  pdf.text(text, pageWidth(pdf) / 2, y, { align: 'center' });
  return y + lineHeight(pdf, fontSize);
}

function writeParagraph(pdf: jsPDF, text: string, y: number, fontSize: number, style = 'normal', indent = 0): number {
  pdf.setFontSize(fontSize);
  pdf.setFont('helvetica', style);
  const lines: string[] = pdf.splitTextToSize(text, contentWidth(pdf) - indent);
  pdf.text(lines, MARGIN + indent, y);
  return y + lines.length * lineHeight(pdf, fontSize);
}

function drawQRCode(pdf: jsPDF, qrCode: QRCode, y: number): number {
  const moduleSize = QR_SIZE_MM / totalModules(qrCode);
  const left = (pageWidth(pdf) - QR_SIZE_MM) / 2;
  pdf.setFillColor(0, 0, 0);
  for (const { row, column, length } of darkModuleRuns(qrCode)) {
    const x = left + (column + QUIET_ZONE_MODULES) * moduleSize;
    const top = y + (row + QUIET_ZONE_MODULES) * moduleSize;
    pdf.rect(x, top, length * moduleSize + SEAM_OVERLAP_MM, moduleSize + SEAM_OVERLAP_MM, 'F');
  }
  return y + QR_SIZE_MM;
}

function drawSecurityCode(pdf: jsPDF, securityCode: string, y: number): number {
  pdf.setFillColor(...CODE_BOX_FILL);
  pdf.setDrawColor(...CODE_BOX_BORDER);
  pdf.setLineWidth(1);
  pdf.roundedRect(MARGIN, y, contentWidth(pdf), CODE_BOX_HEIGHT, 3, 3, 'FD');
  writeCentered(pdf, 'SECURITY CODE:', y + 6, 11);
  writeCentered(pdf, securityCode, y + 14, 18, 'courier');
  return y + CODE_BOX_HEIGHT;
}

function drawLocationBox(pdf: jsPDF, y: number): number {
  const top = writeParagraph(pdf, 'The other part of this document is located at:', y, 10, 'bold');
  pdf.setDrawColor(0, 0, 0);
  pdf.setLineWidth(0.5);
  pdf.rect(MARGIN, top, contentWidth(pdf), LOCATION_BOX_HEIGHT);
  return top + LOCATION_BOX_HEIGHT;
}

function writeInstructions(pdf: jsPDF, websiteURL: string, y: number): number {
  let top = writeParagraph(pdf, 'How to access the information:', y, 10, 'bold') + 1;
  for (const instruction of INSTRUCTIONS) {
    top = writeParagraph(pdf, instruction, top, 9, 'normal', 5) + 0.8;
  }
  return writeParagraph(pdf, `Website: ${websiteURL}`, top + 1, 9, 'normal', 5);
}

function writePage(pdf: jsPDF, { part, qrCode, securityCode, websiteURL }: PrintablePart): void {
  let y = writeCentered(pdf, 'Confidential Information Document', MARGIN, 16);
  y = writeCentered(pdf, `Part ${part} of 2`, y + 1, 12) + 3;
  y = writeParagraph(pdf, 'What is this?', y, 10, 'bold') + 1;
  y = writeParagraph(
    pdf,
    'This document contains important passwords and confidential information. The information is split between ' +
      'two parts for security - both parts are needed to access it.',
    y,
    9
  );
  y = drawQRCode(pdf, qrCode, y + 3) + 6;
  y = drawSecurityCode(pdf, securityCode, y) + 9;
  y = writeInstructions(pdf, websiteURL, y) + 5;
  y = writeParagraph(pdf, 'Important: Both parts and the security code are required!', y, 10, 'bold') + 1;
  y = writeParagraph(
    pdf,
    'Keep this part and the other part in different locations. Anyone who has both parts can read the information.',
    y,
    9
  );
  y = drawLocationBox(pdf, y + 5) + 8;
  pdf.setTextColor(NOTE_GRAY);
  writeParagraph(pdf, recoveryDetails(), y, 7);
  pdf.setTextColor(0);
}

export function downloadPart(printable: PrintablePart): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  writePage(pdf, printable);
  pdf.save(`secret-part-${printable.part}-of-2.pdf`);
}
