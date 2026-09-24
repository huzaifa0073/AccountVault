import {
  attachmentStream,
  loadAttachmentMeta,
  parseByteRange,
  verifySupportFileSignature
} from '../../_shared/support.js';

function notFound() {
  return new Response('Not found', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
  });
}

/**
 * Serves a support attachment via a short-lived signed URL. Uploaded content
 * is never executed: strict MIME, nosniff, a sandboxing CSP, and non-media
 * files are always downloaded instead of rendered.
 */
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const params = {
    id: url.searchParams.get('id') || '',
    exp: url.searchParams.get('exp') || '',
    sig: url.searchParams.get('sig') || ''
  };
  if (!env.DB || !(await verifySupportFileSignature(env, params))) return notFound();

  const meta = await loadAttachmentMeta(env, params.id);
  if (!meta) return notFound();

  const size = Number(meta.size) || 0;
  const range = parseByteRange(request.headers.get('range'), size);
  if (range?.invalid) {
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  }
  const start = range ? range.start : 0;
  const end = range ? range.end : size - 1;
  const inline = meta.kind === 'image' || meta.kind === 'video';
  const filename = String(meta.file_name || 'attachment').replace(/["\\r\n]/g, '');

  const headers = {
    'content-type': meta.mime === 'text/plain' ? 'text/plain; charset=utf-8' : meta.mime,
    'content-length': String(end - start + 1),
    'content-disposition': `${inline ? 'inline' : 'attachment'}; filename="${filename}"`,
    'accept-ranges': 'bytes',
    'cache-control': 'private, max-age=600',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
    'cross-origin-resource-policy': 'same-origin',
    'referrer-policy': 'no-referrer'
  };
  if (range) headers['content-range'] = `bytes ${start}-${end}/${size}`;

  return new Response(attachmentStream(env, meta.id, start, end), { status: range ? 206 : 200, headers });
}
