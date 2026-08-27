import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function pngToIco(pngBuffers) {
  const images = pngBuffers.map((png) => {
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    return { png, width, height };
  });

  const headerSize = 6 + 16 * images.length;
  let offset = headerSize;
  const entries = images.map((img) => {
    const entry = {
      width: img.width >= 256 ? 0 : img.width,
      height: img.height >= 256 ? 0 : img.height,
      size: img.png.length,
      offset
    };
    offset += img.png.length;
    return entry;
  });

  const out = Buffer.alloc(offset);
  out.writeUInt16LE(0, 0);
  out.writeUInt16LE(1, 2);
  out.writeUInt16LE(images.length, 4);
  let cursor = 6;
  for (const entry of entries) {
    out.writeUInt8(entry.width, cursor);
    out.writeUInt8(entry.height, cursor + 1);
    out.writeUInt8(0, cursor + 2);
    out.writeUInt8(0, cursor + 3);
    out.writeUInt16LE(1, cursor + 4);
    out.writeUInt16LE(32, cursor + 6);
    out.writeUInt32LE(entry.size, cursor + 8);
    out.writeUInt32LE(entry.offset, cursor + 12);
    cursor += 16;
  }
  for (let i = 0; i < images.length; i++) {
    images[i].png.copy(out, entries[i].offset);
  }
  return out;
}

const ico = pngToIco([
  readFileSync('static/favicon-32.png'),
  readFileSync('static/favicon-48.png')
]);
if (ico[0] !== 0 || ico[2] !== 1) throw new Error('bad ico header');
writeFileSync('static/favicon.ico', ico);
console.log(`wrote static/favicon.ico (${ico.length} bytes)`);
