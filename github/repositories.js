import { repositoryPath, segment, filePath } from './paths.js';
import { list, paginate } from './pagination.js';

export const getRepositories = (request, user, options) =>
  list(request, user ? '/users/' + encodeURIComponent(user) + '/repos' : '/user/repos', options);

export const repositories = (request, user, options) =>
  paginate(query => getRepositories(request, user, query), options);

export const getRepository = (request, repository, options) =>
  request(repositoryPath(repository), options);

export const getCommits = (request, repository, options) =>
  list(request, repositoryPath(repository) + '/commits', options);

export const getBranches = (request, repository, options) =>
  list(request, repositoryPath(repository) + '/branches', options);

export const getTags = (request, repository, options) =>
  list(request, repositoryPath(repository) + '/tags', options);

export const getReleases = (request, repository, options) =>
  list(request, repositoryPath(repository) + '/releases', options);

export const getContents = (request, repository, path = '', options) =>
  list(request, repositoryPath(repository) + '/contents/' + filePath(path), options);

export const createRepository = (request, body, options = {}) =>
  request('/user/repos', { ...options, method: 'POST', body });

export const updateRepository = (request, repository, body, options = {}) =>
  request(repositoryPath(repository), { ...options, method: 'PATCH', body });

export const getCommit = (request, repository, ref, options = {}) =>
  request(repositoryPath(repository) + '/commits/' + segment(ref), options);

export const getBranch = (request, repository, branch, options = {}) =>
  request(repositoryPath(repository) + '/branches/' + segment(branch), options);

export const getContributors = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/contributors', options);

export const getLanguages = (request, repository, options = {}) =>
  request(repositoryPath(repository) + '/languages', options);

export const getReadme = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/readme', options);

export const putContents = (request, repository, path, body, options = {}) =>
  request(repositoryPath(repository) + '/contents/' + filePath(path), { ...options, method: 'PUT', body });

export const deleteContents = (request, repository, path, body, options = {}) =>
  request(repositoryPath(repository) + '/contents/' + filePath(path), { ...options, method: 'DELETE', body });

export const getForks = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/forks', options);

export const createFork = (request, repository, body = {}, options = {}) =>
  request(repositoryPath(repository) + '/forks', { ...options, method: 'POST', body });

export const getStargazers = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/stargazers', options);

export const starRepository = (request, repository, options = {}) =>
  request('/user/starred' + repositoryPath(repository).slice(6), { ...options, method: 'PUT' });

export const unstarRepository = (request, repository, options = {}) =>
  request('/user/starred' + repositoryPath(repository).slice(6), { ...options, method: 'DELETE' });
