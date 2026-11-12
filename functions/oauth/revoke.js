/** RFC 7009 token revocation. */
import { handleRevoke } from '../_shared/oauth-server.js';

export const onRequest = handleRevoke;
