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
  return repositoryPath(repository) + '/issues/' + idSegment(number);
}
