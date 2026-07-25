export async function billingApi(endpoint, payload = {}, credentials = {}) {
  const response = await fetch(`/api/billing/${endpoint}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...credentials, ...payload })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Billing is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export function createBillingClient({ getCredentials }) {
  return async function billingApiBound(endpoint, payload = {}) {
    return billingApi(endpoint, payload, getCredentials());
  };
}
