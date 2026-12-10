import { GitHubTransport } from './client.js';
import * as repo from './repositories.js';
import * as user from './users.js';
import * as issue from './issues.js';
import * as comment from './comments.js';

import * as pull from './pulls.js';

import * as release from './releases.js';

import * as action from './actions.js';

import * as reaction from './reactions.js';

import * as search from './search.js';

import * as meta from './meta.js';

export { GITHUB_API, GitHubTransport } from './client.js';
export * from './repositories.js';
export * from './users.js';
export * from './issues.js';
export * from './comments.js';

export * from './pulls.js';

export * from './releases.js';

export * from './actions.js';

export * from './reactions.js';

export * from './search.js';

export * from './meta.js';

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
  createRepository(...args) { return repo.createRepository(this, ...args); }
  updateRepository(...args) { return repo.updateRepository(this, ...args); }
  getCommit(...args) { return repo.getCommit(this, ...args); }
  getBranch(...args) { return repo.getBranch(this, ...args); }
  getContributors(...args) { return repo.getContributors(this, ...args); }
  getLanguages(...args) { return repo.getLanguages(this, ...args); }
  getReadme(...args) { return repo.getReadme(this, ...args); }
  putContents(...args) { return repo.putContents(this, ...args); }
  deleteContents(...args) { return repo.deleteContents(this, ...args); }
  getForks(...args) { return repo.getForks(this, ...args); }
  createFork(...args) { return repo.createFork(this, ...args); }
  getStargazers(...args) { return repo.getStargazers(this, ...args); }
  starRepository(...args) { return repo.starRepository(this, ...args); }
  unstarRepository(...args) { return repo.unstarRepository(this, ...args); }
  getFollowers(...args) { return user.getFollowers(this, ...args); }
  getFollowing(...args) { return user.getFollowing(this, ...args); }
  getStarred(...args) { return user.getStarred(this, ...args); }
  getUserOrganizations(...args) { return user.getUserOrganizations(this, ...args); }
  getOrganization(...args) { return user.getOrganization(this, ...args); }
  getOrganizationRepositories(...args) { return user.getOrganizationRepositories(this, ...args); }
  getAuthenticatedUserEmails(...args) { return user.getAuthenticatedUserEmails(this, ...args); }
  getIssueLabels(...args) { return issue.getIssueLabels(this, ...args); }
  getLabels(...args) { return issue.getLabels(this, ...args); }
  createLabel(...args) { return issue.createLabel(this, ...args); }
  addIssueLabels(...args) { return issue.addIssueLabels(this, ...args); }
  setIssueLabels(...args) { return issue.setIssueLabels(this, ...args); }
  removeIssueLabel(...args) { return issue.removeIssueLabel(this, ...args); }
  getMilestones(...args) { return issue.getMilestones(this, ...args); }
  getAssignees(...args) { return issue.getAssignees(this, ...args); }
  lockIssue(...args) { return issue.lockIssue(this, ...args); }
  unlockIssue(...args) { return issue.unlockIssue(this, ...args); }
  getRepositoryComments(...args) { return comment.getRepositoryComments(this, ...args); }
  getPullRequests(...args) { return pull.getPullRequests(this, ...args); }
  getPullRequest(...args) { return pull.getPullRequest(this, ...args); }
  createPullRequest(...args) { return pull.createPullRequest(this, ...args); }
  updatePullRequest(...args) { return pull.updatePullRequest(this, ...args); }
  mergePullRequest(...args) { return pull.mergePullRequest(this, ...args); }
  getPullRequestFiles(...args) { return pull.getPullRequestFiles(this, ...args); }
  getPullRequestCommits(...args) { return pull.getPullRequestCommits(this, ...args); }
  getPullRequestReviews(...args) { return pull.getPullRequestReviews(this, ...args); }
  createPullRequestReview(...args) { return pull.createPullRequestReview(this, ...args); }
  getPullRequestReviewComments(...args) { return pull.getPullRequestReviewComments(this, ...args); }
  createPullRequestReviewComment(...args) { return pull.createPullRequestReviewComment(this, ...args); }
  requestPullRequestReviewers(...args) { return pull.requestPullRequestReviewers(this, ...args); }
  getRelease(...args) { return release.getRelease(this, ...args); }
  getLatestRelease(...args) { return release.getLatestRelease(this, ...args); }
  getReleaseByTag(...args) { return release.getReleaseByTag(this, ...args); }
  createRelease(...args) { return release.createRelease(this, ...args); }
  updateRelease(...args) { return release.updateRelease(this, ...args); }
  deleteRelease(...args) { return release.deleteRelease(this, ...args); }
  getReleaseAssets(...args) { return release.getReleaseAssets(this, ...args); }
  getWorkflows(...args) { return action.getWorkflows(this, ...args); }
  getWorkflow(...args) { return action.getWorkflow(this, ...args); }
  getWorkflowRuns(...args) { return action.getWorkflowRuns(this, ...args); }
  getRunsForWorkflow(...args) { return action.getRunsForWorkflow(this, ...args); }
  getWorkflowRun(...args) { return action.getWorkflowRun(this, ...args); }
  getWorkflowJobs(...args) { return action.getWorkflowJobs(this, ...args); }
  getWorkflowArtifacts(...args) { return action.getWorkflowArtifacts(this, ...args); }
  dispatchWorkflow(...args) { return action.dispatchWorkflow(this, ...args); }
  rerunWorkflow(...args) { return action.rerunWorkflow(this, ...args); }
  cancelWorkflow(...args) { return action.cancelWorkflow(this, ...args); }
  getIssueReactions(...args) { return reaction.getIssueReactions(this, ...args); }
  createIssueReaction(...args) { return reaction.createIssueReaction(this, ...args); }
  deleteIssueReaction(...args) { return reaction.deleteIssueReaction(this, ...args); }
  getCommentReactions(...args) { return reaction.getCommentReactions(this, ...args); }
  createCommentReaction(...args) { return reaction.createCommentReaction(this, ...args); }
  deleteCommentReaction(...args) { return reaction.deleteCommentReaction(this, ...args); }
  searchRepositories(...args) { return search.searchRepositories(this, ...args); }
  searchUsers(...args) { return search.searchUsers(this, ...args); }
  searchCode(...args) { return search.searchCode(this, ...args); }
  searchCommits(...args) { return search.searchCommits(this, ...args); }
  getRateLimit(...args) { return meta.getRateLimit(this, ...args); }
  renderMarkdown(...args) { return meta.renderMarkdown(this, ...args); }
}
