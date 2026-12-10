import { list, paginate, repositoryPath } from './client.js';

export const getRepositories = (client, user, options) =>
  list(client, user ? '/users/' + encodeURIComponent(user) + '/repos' : '/user/repos', options);

export const repositories = (client, user, options) =>
  paginate(query => getRepositories(client, user, query), options);

export const getRepository = (client, repository, options) =>
  client.request(repositoryPath(repository), options);

export const getCommits = (client, repository, options) =>
  list(client, repositoryPath(repository) + '/commits', options);

export const getBranches = (client, repository, options) =>
  list(client, repositoryPath(repository) + '/branches', options);

export const getTags = (client, repository, options) =>
  list(client, repositoryPath(repository) + '/tags', options);

export const getReleases = (client, repository, options) =>
  list(client, repositoryPath(repository) + '/releases', options);

export const getContents = (client, repository, path = '', options) =>
  list(client, repositoryPath(repository) + '/contents/' + path.split('/').map(encodeURIComponent).join('/'), options);
