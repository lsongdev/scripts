export function list(request, path, { signal, headers, responseType, ...query } = {}) {
  return request(path, { signal, headers, responseType, query });
}

export async function* paginate(load, { perPage = 100, signal, ...query } = {}) {
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
    throw new RangeError('perPage must be between 1 and 100');
  }
  for (let page = 1; ; page += 1) {
    const items = await load({ ...query, page, per_page: perPage, signal });
    if (!Array.isArray(items)) throw new TypeError('Expected a paginated array');
    yield* items;
    if (items.length < perPage) return;
  }
}
