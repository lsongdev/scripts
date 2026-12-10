import { issuePath, repositoryPath, segment } from './paths.js';
import { list, paginate } from './pagination.js';

export const getIssues = (request, repository, options) =>
  list(request, repositoryPath(repository) + '/issues', options);

export const issues = (request, repository, options) =>
  paginate(query => getIssues(request, repository, query), options);

export const getIssue = (request, repository, number, options) =>
  request(issuePath(repository, number), options);

export const createIssue = (request, repository, body, options) =>
  request(repositoryPath(repository) + '/issues', { ...options, method: 'POST', body });

export const updateIssue = (request, repository, number, body, options) =>
  request(issuePath(repository, number), { ...options, method: 'PATCH', body });

export const searchIssues = (request, q, options = {}) =>
  list(request, '/search/issues', { ...options, q });

export const getIssueLabels = (request, repository, number, options = {}) =>
  list(request, issuePath(repository, number) + '/labels', options);

export const getLabels = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/labels', options);

export const createLabel = (request, repository, body, options = {}) =>
  request(repositoryPath(repository) + '/labels', { ...options, method: 'POST', body });

export const addIssueLabels = (request, repository, number, body, options = {}) =>
  request(issuePath(repository, number) + '/labels', { ...options, method: 'POST', body });

export const setIssueLabels = (request, repository, number, body, options = {}) =>
  request(issuePath(repository, number) + '/labels', { ...options, method: 'PUT', body });

export const removeIssueLabel = (request, repository, number, name, options = {}) =>
  request(issuePath(repository, number) + '/labels/' + segment(name), { ...options, method: 'DELETE' });

export const getMilestones = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/milestones', options);

export const getAssignees = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/assignees', options);

export const lockIssue = (request, repository, number, body = {}, options = {}) =>
  request(issuePath(repository, number) + '/lock', { ...options, method: 'PUT', body });

export const unlockIssue = (request, repository, number, options = {}) =>
  request(issuePath(repository, number) + '/lock', { ...options, method: 'DELETE' });
