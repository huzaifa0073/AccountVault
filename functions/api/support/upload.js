import { requireAdmin } from '../../_shared/admin.js';
import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import { adminOwnerId, createAttachment } from '../../_shared/support.js';
import { SUPPORT_LIMITS } from '../../../src/lib/support-shared.js';

const MAX_BODY_BYTES = Math.max(SUPPORT_LIMITS.imageBytes, SUPPORT_LIMITS.videoBytes, SUPPORT_LIMITS.fileBytes);

function headerFileName(request) {
  try {
    return decodeURIComponent(request.headers.get('x-file-name') || '').slice(0, 200);
  } catch {
    return '';
  }
}

/**
 * Raw-body upload so the browser can report progress. The file is held as a
 * pending attachment until a ticket message claims it.
 * Admin uploads (x-support-role: admin) require an allowlisted Google session.
 */
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'D1 database binding DB is not configured.' }, 500);

  try {
    let ownerId = '';
    if (request.headers.get('x-support-role') === 'admin') {
      const admin = await requireAdmin(request, env);
      if (!admin) return json({ error: 'Admin access required.', code: 'admin_forbidden' }, 403);
      ownerId = adminOwnerId(admin.email);
    } else {
      const user = await resolveBillingUser(request, env, {
        username: request.headers.get('x-support-user') || '',
        authHash: request.headers.get('x-support-auth') || ''
      });
      if (!user?.userId) return json({ error: 'Sign in to upload attachments.', code: 'auth_required' }, 401);
      ownerId = user.userId;
    }

    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > MAX_BODY_BYTES) {
      return json({ error: 'That file is too large.', code: 'too_large' }, 413);
    }
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > MAX_BODY_BYTES) {
      return json({ error: 'That file is too large.', code: 'too_large' }, 413);
    }

    const attachment = await createAttachment(env, {
      ownerId,
      fileName: headerFileName(request),
      bytes: new Uint8Array(buffer)
    });
    return json({ ok: true, attachment });
  } catch (error) {
    const status = Number(error?.status) || 500;
    return json(
      { error: status >= 500 ? 'Upload failed. Try again.' : error.message, code: error?.code },
      status
    );
  }
}
