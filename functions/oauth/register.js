/** RFC 7591 dynamic client registration for AI apps. */
import { handleRegister } from '../_shared/oauth-server.js';

export const onRequest = handleRegister;
