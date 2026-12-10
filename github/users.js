import { list, segment } from './client.js';

const userPath = user => user ? '/users/' + segment(user) : '/user';

export const getUser = (client, user, options) =>
  client.request(userPath(user), options);

export const getFollowers = (client, user, options = {}) =>
  list(client, userPath(user) + '/followers', options);

export const getFollowing = (client, user, options = {}) =>
  list(client, userPath(user) + '/following', options);

export const getStarred = (client, user, options = {}) =>
  list(client, userPath(user) + '/starred', options);

export const getUserOrganizations = (client, user, options = {}) =>
  list(client, userPath(user) + '/orgs', options);

export const getOrganization = (client, organization, options = {}) =>
  client.request('/orgs/' + segment(organization), options);

export const getOrganizationRepositories = (client, organization, options = {}) =>
  list(client, '/orgs/' + segment(organization) + '/repos', options);

export const getAuthenticatedUserEmails = (client, options = {}) =>
  list(client, '/user/emails', options);
