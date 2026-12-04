import { PDF_TRANSFER_CHUNK_SIZE_BYTES } from './messaging';

const BINARY_SLICE_SIZE = 0x8000;

export function encodeBytesToBase64Chunks(bytes: ArrayBuffer): string[] {
  const uint8Bytes = new Uint8Array(bytes);
  const chunks: string[] = [];

  for (
    let offset = 0;
    offset < uint8Bytes.length;
    offset += PDF_TRANSFER_CHUNK_SIZE_BYTES
  ) {
    const slice = uint8Bytes.subarray(
      offset,
      Math.min(offset + PDF_TRANSFER_CHUNK_SIZE_BYTES, uint8Bytes.length),
    );
    chunks.push(bytesToBase64(slice));
  }

  return chunks;
}

export function decodeBase64ChunksToFile(
  chunks: readonly (string | undefined)[],
  fileName: string,
  expectedTotalChunks?: number,
): File {
  const targetChunkCount = expectedTotalChunks ?? chunks.length;
  if (targetChunkCount <= 0 || chunks.length !== targetChunkCount) {
    throw new Error(
      `Incomplete PDF transfer for "${fileName}" (received ${chunks.length} of ${targetChunkCount} chunks).`,
    );
  }

  const decodedParts: Uint8Array<ArrayBuffer>[] = [];
  let totalByteLength = 0;

  for (let chunkIndex = 0; chunkIndex < targetChunkCount; chunkIndex += 1) {
    const base64Chunk = chunks[chunkIndex];
    if (typeof base64Chunk !== 'string' || base64Chunk.length === 0) {
      throw new Error(
        `Missing PDF chunk ${chunkIndex + 1} of ${targetChunkCount} for "${fileName}".`,
      );
    }
    const decodedBytes = base64ToBytes(base64Chunk);
    totalByteLength += decodedBytes.byteLength;
    decodedParts.push(decodedBytes);
  }

  if (totalByteLength === 0) {
    throw new Error(`Transferred PDF "${fileName}" was empty.`);
  }

  return new File(decodedParts, fileName, { type: 'application/pdf' });
}

function bytesToBase64(bytes: Uint8Array): string {
  const binaryParts: string[] = [];

  for (let offset = 0; offset < bytes.length; offset += BINARY_SLICE_SIZE) {
    const slice = bytes.subarray(offset, offset + BINARY_SLICE_SIZE);
    binaryParts.push(String.fromCharCode(...slice));
  }

  return btoa(binaryParts.join(''));
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binaryString = atob(base64);
  const buffer = new ArrayBuffer(binaryString.length);
  const bytes = new Uint8Array(buffer);

  for (let index = 0; index < binaryString.length; index += 1) {
    bytes[index] = binaryString.charCodeAt(index);
  }

  return bytes;
}
