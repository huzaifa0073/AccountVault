export function googleCallbackUrl(request) {
  const url = new URL(request.url);
  return `${url.origin}/api/auth/google/callback`;
}

export function redirectToAuthScreen(request, errorCode, cookieHeader = '') {
  const requestUrl = new URL(request.url);
  const destination = new URL('/', requestUrl.origin);
  destination.searchParams.set('auth_error', errorCode);

  const headers = new Headers({ location: destination.toString() });
  if (cookieHeader) headers.append('set-cookie', cookieHeader);

  return new Response(null, {
    status: 302,
    headers
  });
}
