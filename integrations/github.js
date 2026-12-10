// Legacy adapter. New code should import resource functions from github/.
import { GITHUB_API, createRequest } from '../github/client.js';
import { getRepositories, getCommits, repositories } from '../github/repositories.js';
import { getIssues, createIssue } from '../github/issues.js';

export { GITHUB_API };

export class GitHubClient {
  constructor({ token, api = GITHUB_API, fetch: fetcher = globalThis.fetch } = {}) {
    this.api = new URL(api);
    this.fetch = fetcher;
    this.token = token;
  }

  request(path, options) {
    return createRequest({ api: this.api, fetch: this.fetch, token: this.token })(path, options);
  }

  getRepositories(user, options) {
    return getRepositories(this.request.bind(this), user, options);
  }

  getCommits(repository, options) {
    return getCommits(this.request.bind(this), repository, options);
  }

  getIssues(repository, options) {
    return getIssues(this.request.bind(this), repository, options);
  }

  createIssue(repository, body, options) {
    return createIssue(this.request.bind(this), repository, body, options);
  }

  repositories(user, options) {
    return repositories(this.request.bind(this), user, options);
  }
}
