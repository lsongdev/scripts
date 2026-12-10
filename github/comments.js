import { issuePath, list, paginate, repositoryPath } from './client.js';

function commentPath(repository, id) {
  if (!/^[1-9][0-9]*$/.test(String(id))) throw new TypeError('Invalid comment ID');
  return repositoryPath(repository) + '/issues/comments/' + id;
}

export const getComments = (client, repository, number, options) =>
  list(client, issuePath(repository, number) + '/comments', options);

export const comments = (client, repository, number, options) =>
  paginate(query => getComments(client, repository, number, query), options);

export const getComment = (client, repository, id, options) =>
  client.request(commentPath(repository, id), options);

export const createComment = (client, repository, number, body, options) =>
  client.request(issuePath(repository, number) + '/comments', {
    ...options, method: 'POST', body: typeof body === 'string' ? { body } : body,
  });

export const updateComment = (client, repository, id, body, options) =>
  client.request(commentPath(repository, id), {
    ...options, method: 'PATCH', body: typeof body === 'string' ? { body } : body,
  });

export const deleteComment = (client, repository, id, options) =>
  client.request(commentPath(repository, id), { ...options, method: 'DELETE' });

export const getRepositoryComments = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/issues/comments', options);
