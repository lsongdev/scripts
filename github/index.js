import { GitHubTransport } from './client.js';
import * as repo from './repositories.js';
import * as user from './users.js';
import * as issue from './issues.js';
import * as comment from './comments.js';

export { GITHUB_API, GitHubTransport } from './client.js';
export * from './repositories.js';
export * from './users.js';
export * from './issues.js';
export * from './comments.js';

export class GitHubClient extends GitHubTransport {
  getRepositories(...args) { return repo.getRepositories(this, ...args); }
  repositories(...args) { return repo.repositories(this, ...args); }
  getRepository(...args) { return repo.getRepository(this, ...args); }
  getCommits(...args) { return repo.getCommits(this, ...args); }
  getBranches(...args) { return repo.getBranches(this, ...args); }
  getTags(...args) { return repo.getTags(this, ...args); }
  getReleases(...args) { return repo.getReleases(this, ...args); }
  getContents(...args) { return repo.getContents(this, ...args); }
  getUser(...args) { return user.getUser(this, ...args); }
  getIssues(...args) { return issue.getIssues(this, ...args); }
  issues(...args) { return issue.issues(this, ...args); }
  getIssue(...args) { return issue.getIssue(this, ...args); }
  createIssue(...args) { return issue.createIssue(this, ...args); }
  updateIssue(...args) { return issue.updateIssue(this, ...args); }
  searchIssues(...args) { return issue.searchIssues(this, ...args); }
  getComments(...args) { return comment.getComments(this, ...args); }
  comments(...args) { return comment.comments(this, ...args); }
  getComment(...args) { return comment.getComment(this, ...args); }
  createComment(...args) { return comment.createComment(this, ...args); }
  updateComment(...args) { return comment.updateComment(this, ...args); }
  deleteComment(...args) { return comment.deleteComment(this, ...args); }
}
