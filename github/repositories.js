import { list, paginate, repositoryPath, segment, filePath } from './client.js';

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
  list(client, repositoryPath(repository) + '/contents/' + filePath(path), options);

export const createRepository = (client, body, options = {}) =>
  client.request('/user/repos', { ...options, method: 'POST', body });

export const updateRepository = (client, repository, body, options = {}) =>
  client.request(repositoryPath(repository), { ...options, method: 'PATCH', body });

export const getCommit = (client, repository, ref, options = {}) =>
  client.request(repositoryPath(repository) + '/commits/' + segment(ref), options);

export const getBranch = (client, repository, branch, options = {}) =>
  client.request(repositoryPath(repository) + '/branches/' + segment(branch), options);

export const getContributors = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/contributors', options);

export const getLanguages = (client, repository, options = {}) =>
  client.request(repositoryPath(repository) + '/languages', options);

export const getReadme = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/readme', options);

export const putContents = (client, repository, path, body, options = {}) =>
  client.request(repositoryPath(repository) + '/contents/' + filePath(path), { ...options, method: 'PUT', body });

export const deleteContents = (client, repository, path, body, options = {}) =>
  client.request(repositoryPath(repository) + '/contents/' + filePath(path), { ...options, method: 'DELETE', body });

export const getForks = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/forks', options);

export const createFork = (client, repository, body = {}, options = {}) =>
  client.request(repositoryPath(repository) + '/forks', { ...options, method: 'POST', body });

export const getStargazers = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/stargazers', options);

export const starRepository = (client, repository, options = {}) =>
  client.request('/user/starred' + repositoryPath(repository).slice(6), { ...options, method: 'PUT' });

export const unstarRepository = (client, repository, options = {}) =>
  client.request('/user/starred' + repositoryPath(repository).slice(6), { ...options, method: 'DELETE' });
