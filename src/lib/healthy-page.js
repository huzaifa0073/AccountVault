const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Right after a deploy, Cloudflare can briefly answer with its own bare
 * "500 Internal Error" page while the new version switches over. Before any
 * automatic reload, ask for the page first and only go once it really loads
 * (backing off 1s, 2s, 4s… for about a minute, then going anyway).
 * @returns {Promise<boolean>} whether a healthy answer was seen
 */
export async function waitForHealthyPage(url, { fetchImpl = fetch, sleep = wait, attempts = 7 } = {}) {
  let delay = 1000;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { accept: 'text/html' }
      });
      const type = response.headers.get('content-type') || '';
      if (response.ok && type.includes('text/html')) return true;
    } catch {
      // Offline or mid-switchover: try again shortly.
    }
    if (attempt < attempts - 1) {
      await sleep(delay);
      delay = Math.min(delay * 2, 15_000);
    }
  }
  return false;
}
