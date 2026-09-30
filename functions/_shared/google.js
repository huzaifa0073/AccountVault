export function googleCallbackUrl(request) {
  const url = new URL(request.url);
  return `${url.origin}/api/auth/google/callback`;
}

/** Where a finished Google sign-in goes: the `next` cookie if it is a safe local path, else the vault. */
export function postSignInPath(rawNext) {
  const next = String(rawNext || '').trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/app';
  return next.slice(0, 200);
}

/** Failed Google sign-ins go back to /login, where the vault app shows the error. */
export function redirectToAuthScreen(request, errorCode, cookieHeader = '') {
  const requestUrl = new URL(request.url);
  const destination = new URL('/login', requestUrl.origin);
  destination.searchParams.set('auth_error', errorCode);

  const headers = new Headers({ location: destination.toString() });
  if (cookieHeader) headers.append('set-cookie', cookieHeader);

  return new Response(null, {
    status: 302,
    headers
  });
}
