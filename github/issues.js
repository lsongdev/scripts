import { issuePath, list, paginate, repositoryPath } from './client.js';

export const getIssues = (client, repository, options) =>
  list(client, repositoryPath(repository) + '/issues', options);

export const issues = (client, repository, options) =>
  paginate(query => getIssues(client, repository, query), options);

export const getIssue = (client, repository, number, options) =>
  client.request(issuePath(repository, number), options);

export const createIssue = (client, repository, body, options) =>
  client.request(repositoryPath(repository) + '/issues', { ...options, method: 'POST', body });

export const updateIssue = (client, repository, number, body, options) =>
  client.request(issuePath(repository, number), { ...options, method: 'PATCH', body });

export const searchIssues = (client, q, options = {}) =>
  list(client, '/search/issues', { ...options, q });
