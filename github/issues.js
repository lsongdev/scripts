import { issuePath, list, paginate, repositoryPath, segment } from './client.js';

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

export const getIssueLabels = (client, repository, number, options = {}) =>
  list(client, issuePath(repository, number) + '/labels', options);

export const getLabels = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/labels', options);

export const createLabel = (client, repository, body, options = {}) =>
  client.request(repositoryPath(repository) + '/labels', { ...options, method: 'POST', body });

export const addIssueLabels = (client, repository, number, body, options = {}) =>
  client.request(issuePath(repository, number) + '/labels', { ...options, method: 'POST', body });

export const setIssueLabels = (client, repository, number, body, options = {}) =>
  client.request(issuePath(repository, number) + '/labels', { ...options, method: 'PUT', body });

export const removeIssueLabel = (client, repository, number, name, options = {}) =>
  client.request(issuePath(repository, number) + '/labels/' + segment(name), { ...options, method: 'DELETE' });

export const getMilestones = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/milestones', options);

export const getAssignees = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/assignees', options);

export const lockIssue = (client, repository, number, body = {}, options = {}) =>
  client.request(issuePath(repository, number) + '/lock', { ...options, method: 'PUT', body });

export const unlockIssue = (client, repository, number, options = {}) =>
  client.request(issuePath(repository, number) + '/lock', { ...options, method: 'DELETE' });
