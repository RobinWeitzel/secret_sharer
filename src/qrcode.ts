import { create, type QRCode } from 'qrcode';

export type { QRCode };

export const QUIET_ZONE_MODULES = 4;
export const MAX_QR_CODE_BYTES = 1663;

const ERROR_CORRECTION_LEVEL = 'Q';
const PREVIEW_PIXELS_PER_MODULE = 4;

export interface ModuleRun {
  row: number;
  column: number;
  length: number;
}

export const createQRCode = (text: string): QRCode => create(text, { errorCorrectionLevel: ERROR_CORRECTION_LEVEL });

export const totalModules = (qrCode: QRCode): number => qrCode.modules.size + 2 * QUIET_ZONE_MODULES;

export function darkModuleRuns({ modules }: QRCode): ModuleRun[] {
  const runs: ModuleRun[] = [];
  for (let row = 0; row < modules.size; row++) {
    let start = -1;
    for (let column = 0; column <= modules.size; column++) {
      const dark = column < modules.size && Boolean(modules.get(row, column));
      if (dark && start < 0) start = column;
      if (!dark && start >= 0) {
        runs.push({ row, column: start, length: column - start });
        start = -1;
      }
    }
  }
  return runs;
}

export function renderQRCode(container: HTMLElement, qrCode: QRCode, label: string): void {
  const scale = PREVIEW_PIXELS_PER_MODULE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = totalModules(qrCode) * scale;
  canvas.className = 'w-full h-auto [image-rendering:pixelated]';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);

  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#000';
  for (const { row, column, length } of darkModuleRuns(qrCode)) {
    context.fillRect((column + QUIET_ZONE_MODULES) * scale, (row + QUIET_ZONE_MODULES) * scale, length * scale, scale);
  }
  container.replaceChildren(canvas);
}
