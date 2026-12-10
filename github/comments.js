import { issuePath, repositoryPath } from './paths.js';
import { list, paginate } from './pagination.js';

function commentPath(repository, id) {
  if (!/^[1-9][0-9]*$/.test(String(id))) throw new TypeError('Invalid comment ID');
  return repositoryPath(repository) + '/issues/comments/' + id;
}

export const getComments = (request, repository, number, options) =>
  list(request, issuePath(repository, number) + '/comments', options);

export const comments = (request, repository, number, options) =>
  paginate(query => getComments(request, repository, number, query), options);

export const getComment = (request, repository, id, options) =>
  request(commentPath(repository, id), options);

export const createComment = (request, repository, number, body, options) =>
  request(issuePath(repository, number) + '/comments', {
    ...options, method: 'POST', body: typeof body === 'string' ? { body } : body,
  });

export const updateComment = (request, repository, id, body, options) =>
  request(commentPath(repository, id), {
    ...options, method: 'PATCH', body: typeof body === 'string' ? { body } : body,
  });

export const deleteComment = (request, repository, id, options) =>
  request(commentPath(repository, id), { ...options, method: 'DELETE' });

export const getRepositoryComments = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/issues/comments', options);
