import { list } from './client.js';

export const searchRepositories = (client, q, options = {}) =>
  list(client, '/search/repositories', { ...options, q });

export const searchUsers = (client, q, options = {}) =>
  list(client, '/search/users', { ...options, q });

export const searchCode = (client, q, options = {}) =>
  list(client, '/search/code', { ...options, q });

export const searchCommits = (client, q, options = {}) =>
  list(client, '/search/commits', { ...options, q });
