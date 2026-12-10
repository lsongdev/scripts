import { repositoryPath, idSegment, segment } from './paths.js';
import { list } from './pagination.js';

const runPath = (repository, id) => repositoryPath(repository) + '/actions/runs/' + idSegment(id);

export const getWorkflows = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/actions/workflows', options);

export const getWorkflow = (request, repository, workflow, options = {}) =>
  request(repositoryPath(repository) + '/actions/workflows/' + segment(workflow), options);

export const getWorkflowRuns = (request, repository, options = {}) =>
  list(request, repositoryPath(repository) + '/actions/runs', options);

export const getRunsForWorkflow = (request, repository, workflow, options = {}) =>
  list(request, repositoryPath(repository) + '/actions/workflows/' + segment(workflow) + '/runs', options);

export const getWorkflowRun = (request, repository, id, options = {}) =>
  request(runPath(repository, id), options);

export const getWorkflowJobs = (request, repository, id, options = {}) =>
  list(request, runPath(repository, id) + '/jobs', options);

export const getWorkflowArtifacts = (request, repository, id, options = {}) =>
  list(request, runPath(repository, id) + '/artifacts', options);

export const dispatchWorkflow = (request, repository, workflow, body, options = {}) =>
  request(repositoryPath(repository) + '/actions/workflows/' + segment(workflow) + '/dispatches', { ...options, method: 'POST', body });

export const rerunWorkflow = (request, repository, id, options = {}) =>
  request(runPath(repository, id) + '/rerun', { ...options, method: 'POST' });

export const cancelWorkflow = (request, repository, id, options = {}) =>
  request(runPath(repository, id) + '/cancel', { ...options, method: 'POST' });
