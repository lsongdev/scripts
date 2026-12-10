
export const getRateLimit = (request, options = {}) =>
  request('/rate_limit', options);

export const renderMarkdown = (request, text, options = {}) => {
  const { mode, context, ...requestOptions } = options;
  return request('/markdown', { ...requestOptions, method: 'POST', body: { text, mode, context }, responseType: 'text' });
};
