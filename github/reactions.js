import { repositoryPath, issuePath, list, idSegment } from './client.js';

const commentReactionPath = (repository, id) => repositoryPath(repository) + '/issues/comments/' + idSegment(id) + '/reactions';

export const getIssueReactions = (client, repository, number, options = {}) =>
  list(client, issuePath(repository, number) + '/reactions', options);

export const createIssueReaction = (client, repository, number, body, options = {}) =>
  client.request(issuePath(repository, number) + '/reactions', { ...options, method: 'POST', body });

export const deleteIssueReaction = (client, repository, number, id, options = {}) =>
  client.request(issuePath(repository, number) + '/reactions/' + idSegment(id), { ...options, method: 'DELETE' });

export const getCommentReactions = (client, repository, id, options = {}) =>
  list(client, commentReactionPath(repository, id), options);

export const createCommentReaction = (client, repository, id, body, options = {}) =>
  client.request(commentReactionPath(repository, id), { ...options, method: 'POST', body });

export const deleteCommentReaction = (client, repository, id, reaction, options = {}) =>
  client.request(commentReactionPath(repository, id) + '/' + idSegment(reaction), { ...options, method: 'DELETE' });
