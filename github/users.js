import { segment } from './paths.js';
import { list } from './pagination.js';

const userPath = user => user ? '/users/' + segment(user) : '/user';

export const getUser = (request, user, options) =>
  request(userPath(user), options);

export const getFollowers = (request, user, options = {}) =>
  list(request, userPath(user) + '/followers', options);

export const getFollowing = (request, user, options = {}) =>
  list(request, userPath(user) + '/following', options);

export const getStarred = (request, user, options = {}) =>
  list(request, userPath(user) + '/starred', options);

export const getUserOrganizations = (request, user, options = {}) =>
  list(request, userPath(user) + '/orgs', options);

export const getOrganization = (request, organization, options = {}) =>
  request('/orgs/' + segment(organization), options);

export const getOrganizationRepositories = (request, organization, options = {}) =>
  list(request, '/orgs/' + segment(organization) + '/repos', options);

export const getAuthenticatedUserEmails = (request, options = {}) =>
  list(request, '/user/emails', options);
