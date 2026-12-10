import { repositoryPath, idSegment } from './paths.js';
import { list } from './pagination.js';

const pullPath = (repository, number) => repositoryPath(repository) + '/pulls/' + idSegment(number);

export const getPullRequests = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/pulls', options);

export const getPullRequest = (request, repository, number, options = {}) =>
  request(pullPath(repository, number), options);

export const createPullRequest = (request, repository, body, options = {}) =>
  request(repositoryPath(repository) + '/pulls', { ...options, method: 'POST', body });

export const updatePullRequest = (request, repository, number, body, options = {}) =>
  request(pullPath(repository, number), { ...options, method: 'PATCH', body });

export const mergePullRequest = (request, repository, number, body = {}, options = {}) =>
  request(pullPath(repository, number) + '/merge', { ...options, method: 'PUT', body });

export const getPullRequestFiles = (request, repository, number, options = {}) =>
  list(request, pullPath(repository, number) + '/files', options);

export const getPullRequestCommits = (request, repository, number, options = {}) =>
  list(request, pullPath(repository, number) + '/commits', options);

export const getPullRequestReviews = (request, repository, number, options = {}) =>
  list(request, pullPath(repository, number) + '/reviews', options);

export const createPullRequestReview = (request, repository, number, body, options = {}) =>
  request(pullPath(repository, number) + '/reviews', { ...options, method: 'POST', body });

export const getPullRequestReviewComments = (request, repository, number, options = {}) =>
  list(request, pullPath(repository, number) + '/comments', options);

export const createPullRequestReviewComment = (request, repository, number, body, options = {}) =>
  request(pullPath(repository, number) + '/comments', { ...options, method: 'POST', body });

export const requestPullRequestReviewers = (request, repository, number, body, options = {}) =>
  request(pullPath(repository, number) + '/requested_reviewers', { ...options, method: 'POST', body });
