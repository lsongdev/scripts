export const GITHUB_API = 'https://api.github.com';

export function repositoryPath(repository) {
  const [owner, name, ...rest] = repository.split('/');
  if (!owner || !name || rest.length || [owner, name].some(part => part === '.' || part === '..')) {
    throw new TypeError('repository must use the owner/name form');
  }
  return '/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(name);
}

export function segment(value) {
  const text = String(value);
  if (!text || text === '.' || text === '..' || value == null) throw new TypeError('Invalid path segment');
  return encodeURIComponent(text);
}

export function idSegment(value) {
  if (!/^[1-9][0-9]*$/.test(String(value))) throw new TypeError('Invalid positive ID');
  return String(value);
}

export function filePath(path) {
  return path ? path.split('/').map(segment).join('/') : '';
}

export function issuePath(repository, number) {
  if (!Number.isSafeInteger(Number(number)) || Number(number) < 1) {
    throw new TypeError('issue number must be a positive integer');
  }
  return repositoryPath(repository) + '/issues/' + Number(number);
}

export class GitHubTransport {
  constructor({ token, api = GITHUB_API, fetch: request = globalThis.fetch } = {}) {
    this.api = new URL(api);
    this.fetch = request;
    this.token = token;
  }

  async request(path, { method = 'GET', body, headers, signal, query, responseType = 'json' } = {}) {
    const url = new URL(path, this.api);
    if (url.origin !== this.api.origin) throw new TypeError('Cross-origin GitHub API request');
    for (const [key, value] of Object.entries(query || {})) {
      if (value != null) url.searchParams.set(key, String(value));
    }
    const requestHeaders = new Headers(headers);
    if (!requestHeaders.has('Accept')) requestHeaders.set('Accept', 'application/vnd.github+json');
    requestHeaders.set('X-GitHub-Api-Version', '2022-11-28');
    if (this.token) requestHeaders.set('Authorization', 'Bearer ' + this.token);
    if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');
    const response = await this.fetch(url, {
      method, headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
    if (!response.ok) {
      const error = new Error('GitHub request failed: ' + response.status);
      error.response = response;
      throw error;
    }
    if (response.status === 204 || response.status === 205) return null;
    if (responseType === 'text') return response.text();
    if (responseType === 'blob') return response.blob();
    if (responseType === 'response') return response;
    return response.json();
  }
}

export function list(client, path, { signal, headers, responseType, ...query } = {}) {
  return client.request(path, { signal, headers, responseType, query });
}

export async function* paginate(load, { perPage = 100, signal, ...query } = {}) {
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
    throw new RangeError('perPage must be between 1 and 100');
  }
  for (let page = 1; ; page += 1) {
    const items = await load({ ...query, page, per_page: perPage, signal });
    yield* items;
    if (items.length < perPage) return;
  }
}
