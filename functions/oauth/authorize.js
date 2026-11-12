/** Checks the AI app's sign-in request, then shows the /connect consent page. */
import { handleAuthorize } from '../_shared/oauth-server.js';

export const onRequestGet = handleAuthorize;
