// Decodes a .fig export (zip containing canvas.fig in Figma's "fig-kiwi" format).
// OpenPencil can export this format; it is not human readable, so we turn it into JSON.
'use strict';
const { unzipSync } = require('fflate');
const kiwi = require('kiwi-schema');
const pako = require('pako');
const fzstd = require('fzstd');

const ZSTD_MAGIC = [0x28, 0xb5];

function inflate(bytes) {
  if (bytes[0] === ZSTD_MAGIC[0] && bytes[1] === ZSTD_MAGIC[1]) return fzstd.decompress(bytes);
  try {
    return pako.inflateRaw(bytes);
  } catch {
    return pako.inflate(bytes);
  }
}

/** @param {Uint8Array} canvas raw canvas.fig bytes */
function decodeCanvas(canvas) {
  const view = Buffer.from(canvas);
  const header = view.subarray(0, 8).toString('latin1');
  if (!header.startsWith('fig-kiwi')) throw new Error(`Not a fig-kiwi file (header: ${header})`);
  let offset = 12; // 8-byte magic + uint32 version
  const chunks = [];
  while (offset < view.length) {
    const len = view.readUInt32LE(offset);
    offset += 4;
    chunks.push(view.subarray(offset, offset + len));
    offset += len;
  }
  const schema = kiwi.compileSchema(kiwi.decodeBinarySchema(inflate(chunks[0])));
  return schema.decodeMessage(inflate(chunks[1]));
}

/** @param {Uint8Array} zipBytes bytes of a .fig / .op.fig file */
function decodeFigFile(zipBytes) {
  const files = unzipSync(zipBytes);
  if (!files['canvas.fig']) throw new Error('canvas.fig not found in archive');
  return { message: decodeCanvas(files['canvas.fig']), thumbnail: files['thumbnail.png'] };
}

const guid = (g) => (g ? `${g.sessionID}:${g.localID}` : null);
const toHex = (c) =>
  '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');

// Like toHex, but keeps opacity as #rrggbbaa when the colour is not solid.
const toHexAlpha = (c) =>
  toHex(c) + ((c.a ?? 1) < 1 ? Math.round(c.a * 255).toString(16).padStart(2, '0') : '');

module.exports = { decodeFigFile, guid, toHex, toHexAlpha };
