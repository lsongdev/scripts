export const GITHUB_API = 'https://api.github.com';

/** Create an isolated REST request function. No requests are made on import. */
export function createRequest({ token, api = GITHUB_API, fetch: fetcher = globalThis.fetch } = {}) {
  const base = new URL(api);
  return async function request(path, { method = 'GET', body, headers, signal, query, responseType = 'json' } = {}) {
    const url = new URL(path, base);
    if (url.origin !== base.origin) throw new TypeError('Cross-origin GitHub API request');
    for (const [key, value] of Object.entries(query || {})) {
      if (value != null) url.searchParams.set(key, String(value));
    }

    const requestHeaders = new Headers(headers);
    if (!requestHeaders.has('Accept')) requestHeaders.set('Accept', 'application/vnd.github+json');
    requestHeaders.set('X-GitHub-Api-Version', '2022-11-28');
    if (token) requestHeaders.set('Authorization', 'Bearer ' + token);
    if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');

    const response = await fetcher(url, {
      method, headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
    if (!response.ok) {
      const error = new Error('GitHub request failed: ' + response.status);
      error.response = response;
      throw error;
    }
    if (responseType === 'response') return response;
    if (response.status === 204 || response.status === 205) return null;
    if (responseType === 'text') return response.text();
    if (responseType === 'blob') return response.blob();
    return response.json();
  };
}
