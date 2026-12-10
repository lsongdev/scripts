import { repositoryPath, idSegment, segment } from './paths.js';
import { list } from './pagination.js';

const releasePath = (repository, id) => repositoryPath(repository) + '/releases/' + idSegment(id);

export const getRelease = (request, repository, id, options = {}) =>
  request(releasePath(repository, id), options);

export const getLatestRelease = (request, repository, options = {}) =>
  request(repositoryPath(repository) + '/releases/latest', options);

export const getReleaseByTag = (request, repository, tag, options = {}) =>
  request(repositoryPath(repository) + '/releases/tags/' + segment(tag), options);

export const createRelease = (request, repository, body, options = {}) =>
  request(repositoryPath(repository) + '/releases', { ...options, method: 'POST', body });

export const updateRelease = (request, repository, id, body, options = {}) =>
  request(releasePath(repository, id), { ...options, method: 'PATCH', body });

export const deleteRelease = (request, repository, id, options = {}) =>
  request(releasePath(repository, id), { ...options, method: 'DELETE' });

export const getReleaseAssets = (request, repository, id, options = {}) =>
  list(request, releasePath(repository, id) + '/assets', options);
