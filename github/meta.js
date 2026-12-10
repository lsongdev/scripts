
export const getRateLimit = (request, options = {}) =>
  request('/rate_limit', options);

export const renderMarkdown = (request, text, options = {}) => {
  const { mode, context, ...request } = options;
  return request('/markdown', { ...request, method: 'POST', body: { text, mode, context }, responseType: 'text' });
};
