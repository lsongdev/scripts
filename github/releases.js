import { repositoryPath, list, idSegment, segment } from './client.js';

const releasePath = (repository, id) => repositoryPath(repository) + '/releases/' + idSegment(id);

export const getRelease = (client, repository, id, options = {}) =>
  client.request(releasePath(repository, id), options);

export const getLatestRelease = (client, repository, options = {}) =>
  client.request(repositoryPath(repository) + '/releases/latest', options);

export const getReleaseByTag = (client, repository, tag, options = {}) =>
  client.request(repositoryPath(repository) + '/releases/tags/' + segment(tag), options);

export const createRelease = (client, repository, body, options = {}) =>
  client.request(repositoryPath(repository) + '/releases', { ...options, method: 'POST', body });

export const updateRelease = (client, repository, id, body, options = {}) =>
  client.request(releasePath(repository, id), { ...options, method: 'PATCH', body });

export const deleteRelease = (client, repository, id, options = {}) =>
  client.request(releasePath(repository, id), { ...options, method: 'DELETE' });

export const getReleaseAssets = (client, repository, id, options = {}) =>
  list(client, releasePath(repository, id) + '/assets', options);
