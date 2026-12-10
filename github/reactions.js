import { repositoryPath, issuePath, idSegment } from './paths.js';
import { list } from './pagination.js';

const commentReactionPath = (repository, id) => repositoryPath(repository) + '/issues/comments/' + idSegment(id) + '/reactions';

export const getIssueReactions = (request, repository, number, options = {}) =>
  list(request, issuePath(repository, number) + '/reactions', options);

export const createIssueReaction = (request, repository, number, body, options = {}) =>
  request(issuePath(repository, number) + '/reactions', { ...options, method: 'POST', body });

export const deleteIssueReaction = (request, repository, number, id, options = {}) =>
  request(issuePath(repository, number) + '/reactions/' + idSegment(id), { ...options, method: 'DELETE' });

export const getCommentReactions = (request, repository, id, options = {}) =>
  list(request, commentReactionPath(repository, id), options);

export const createCommentReaction = (request, repository, id, body, options = {}) =>
  request(commentReactionPath(repository, id), { ...options, method: 'POST', body });

export const deleteCommentReaction = (request, repository, id, reaction, options = {}) =>
  request(commentReactionPath(repository, id) + '/' + idSegment(reaction), { ...options, method: 'DELETE' });
