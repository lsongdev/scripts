import { repositoryPath, list, idSegment } from './client.js';

const pullPath = (repository, number) => repositoryPath(repository) + '/pulls/' + idSegment(number);

export const getPullRequests = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/pulls', options);

export const getPullRequest = (client, repository, number, options = {}) =>
  client.request(pullPath(repository, number), options);

export const createPullRequest = (client, repository, body, options = {}) =>
  client.request(repositoryPath(repository) + '/pulls', { ...options, method: 'POST', body });

export const updatePullRequest = (client, repository, number, body, options = {}) =>
  client.request(pullPath(repository, number), { ...options, method: 'PATCH', body });

export const mergePullRequest = (client, repository, number, body = {}, options = {}) =>
  client.request(pullPath(repository, number) + '/merge', { ...options, method: 'PUT', body });

export const getPullRequestFiles = (client, repository, number, options = {}) =>
  list(client, pullPath(repository, number) + '/files', options);

export const getPullRequestCommits = (client, repository, number, options = {}) =>
  list(client, pullPath(repository, number) + '/commits', options);

export const getPullRequestReviews = (client, repository, number, options = {}) =>
  list(client, pullPath(repository, number) + '/reviews', options);

export const createPullRequestReview = (client, repository, number, body, options = {}) =>
  client.request(pullPath(repository, number) + '/reviews', { ...options, method: 'POST', body });

export const getPullRequestReviewComments = (client, repository, number, options = {}) =>
  list(client, pullPath(repository, number) + '/comments', options);

export const createPullRequestReviewComment = (client, repository, number, body, options = {}) =>
  client.request(pullPath(repository, number) + '/comments', { ...options, method: 'POST', body });

export const requestPullRequestReviewers = (client, repository, number, body, options = {}) =>
  client.request(pullPath(repository, number) + '/requested_reviewers', { ...options, method: 'POST', body });
