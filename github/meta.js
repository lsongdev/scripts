
export const getRateLimit = (client, options = {}) =>
  client.request('/rate_limit', options);

export const renderMarkdown = (client, text, options = {}) => {
  const { mode, context, ...request } = options;
  return client.request('/markdown', { ...request, method: 'POST', body: { text, mode, context }, responseType: 'text' });
};
