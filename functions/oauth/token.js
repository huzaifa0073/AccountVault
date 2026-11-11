/** Exchanges a sign-in code or refresh token for connector tokens. */
import { handleToken } from '../_shared/oauth-server.js';

export const onRequest = handleToken;
