const SUPPORTED_BROWSERS = ['Chrome 103+', 'Edge 103+', 'Firefox 113+', 'Safari 16.4+'];

function supportsDeflateRaw(): boolean {
  try {
    new CompressionStream('deflate-raw');
    new DecompressionStream('deflate-raw');
    return true;
  } catch {
    return false;
  }
}

const REQUIREMENTS: Array<[string, () => boolean]> = [
  ['Web Crypto API', () => Boolean(window.crypto?.subtle)],
  ['Compression Streams API', supportsDeflateRaw],
];

const listItems = (items: string[]): string => items.map((item) => `<li>${item}</li>`).join('');

function showCompatibilityError(missingFeatures: string[]): void {
  document.body.innerHTML = `
    <div class="fixed inset-0 flex items-center justify-center p-5 bg-gradient-to-br from-red-50 to-red-100">
      <div class="bg-white p-10 rounded-xl shadow-md max-w-lg text-gray-700 leading-relaxed">
        <h1 class="text-2xl font-bold text-red-600 mb-5">Browser Not Supported</h1>
        <p class="mb-4">Your browser doesn't support the following features required by Secret Sharer:</p>
        <ul class="list-disc ml-5 mb-5 text-gray-500">${listItems(missingFeatures)}</ul>
        <p class="mb-4">Please use one of the following browsers:</p>
        <ul class="list-disc ml-5 mb-5 text-gray-500">${listItems(SUPPORTED_BROWSERS)}</ul>
      </div>
    </div>
  `;
}

export function ensureBrowserSupport(): boolean {
  const missingFeatures = REQUIREMENTS.filter(([, isSupported]) => !isSupported()).map(([name]) => name);
  if (missingFeatures.length > 0) showCompatibilityError(missingFeatures);
  return missingFeatures.length === 0;
}
