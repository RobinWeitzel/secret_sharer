import { readHalvesFromLink } from '../links';
import { addsMissingHalf, hasAnyHalf, type Halves } from '../secrets';

export interface HalfHandlers {
  current: () => Halves;
  receive: (received: Halves) => void;
}

export type LinkCheck = { halves: Halves } | { problem: string };

const NOT_A_DOCUMENT = 'This does not belong to a Secret Sharer document. Please use the QR code on the document.';
const SAME_PART = 'This part was already scanned. Please use the QR code on the other part of the document.';

function readHalves(link: string): Halves | null {
  try {
    return readHalvesFromLink(link);
  } catch {
    return null;
  }
}

export function checkScannedLink(link: string, current: Halves): LinkCheck {
  const halves = readHalves(link);
  if (!halves || !hasAnyHalf(halves)) return { problem: NOT_A_DOCUMENT };
  if (!addsMissingHalf(current, halves)) return { problem: SAME_PART };
  return { halves };
}
