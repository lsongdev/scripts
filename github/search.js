import { list } from './pagination.js';

export const searchRepositories = (request, q, options = {}) =>
  list(request, '/search/repositories', { ...options, q });

export const searchUsers = (request, q, options = {}) =>
  list(request, '/search/users', { ...options, q });

export const searchCode = (request, q, options = {}) =>
  list(request, '/search/code', { ...options, q });

export const searchCommits = (request, q, options = {}) =>
  list(request, '/search/commits', { ...options, q });
