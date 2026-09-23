import { providerCallbackUrl, redirectToAuthScreen } from './oauth.js';

export { redirectToAuthScreen };

export function googleCallbackUrl(request) {
  return providerCallbackUrl(request, 'google');
}
