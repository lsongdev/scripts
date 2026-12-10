import { repositoryPath, list, idSegment, segment } from './client.js';

const runPath = (repository, id) => repositoryPath(repository) + '/actions/runs/' + idSegment(id);

export const getWorkflows = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/actions/workflows', options);

export const getWorkflow = (client, repository, workflow, options = {}) =>
  client.request(repositoryPath(repository) + '/actions/workflows/' + segment(workflow), options);

export const getWorkflowRuns = (client, repository, options = {}) =>
  list(client, repositoryPath(repository) + '/actions/runs', options);

export const getRunsForWorkflow = (client, repository, workflow, options = {}) =>
  list(client, repositoryPath(repository) + '/actions/workflows/' + segment(workflow) + '/runs', options);

export const getWorkflowRun = (client, repository, id, options = {}) =>
  client.request(runPath(repository, id), options);

export const getWorkflowJobs = (client, repository, id, options = {}) =>
  list(client, runPath(repository, id) + '/jobs', options);

export const getWorkflowArtifacts = (client, repository, id, options = {}) =>
  list(client, runPath(repository, id) + '/artifacts', options);

export const dispatchWorkflow = (client, repository, workflow, body, options = {}) =>
  client.request(repositoryPath(repository) + '/actions/workflows/' + segment(workflow) + '/dispatches', { ...options, method: 'POST', body });

export const rerunWorkflow = (client, repository, id, options = {}) =>
  client.request(runPath(repository, id) + '/rerun', { ...options, method: 'POST' });

export const cancelWorkflow = (client, repository, id, options = {}) =>
  client.request(runPath(repository, id) + '/cancel', { ...options, method: 'POST' });
