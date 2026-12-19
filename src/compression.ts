import type { Bytes } from './encoding';

async function transform(bytes: Bytes, stream: CompressionStream | DecompressionStream): Promise<Bytes> {
  const output = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(output).arrayBuffer());
}

export function compress(bytes: Bytes, format: CompressionFormat = 'deflate-raw'): Promise<Bytes> {
  return transform(bytes, new CompressionStream(format));
}

export function decompress(bytes: Bytes, format: CompressionFormat = 'deflate-raw'): Promise<Bytes> {
  return transform(bytes, new DecompressionStream(format));
}
