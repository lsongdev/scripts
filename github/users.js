export const getUser = (client, user, options) =>
  client.request(user ? '/users/' + encodeURIComponent(user) : '/user', options);
