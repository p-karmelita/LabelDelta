import { route } from "@forge/api";

import { PLACEMENT_PROPERTY } from "../domain/constants.js";
import { NotFoundError, ValidationError } from "../domain/errors.js";

// Every function takes `client`: api.asUser() to act with the caller's Jira
// permissions, api.asApp() where no user is present (workflow validators).

const ISSUE_KEY = /^[A-Za-z][A-Za-z0-9_]*-\d+$/;
const PROJECT_REF = /^([A-Za-z][A-Za-z0-9_]{1,19}|\d+)$/;
const SEARCH_PAGE = 100;

const JSON_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
};

export const isIssueKey = (value) =>
  typeof value === "string" && ISSUE_KEY.test(value.trim());

export const isProjectRef = (value) =>
  typeof value === "string" && PROJECT_REF.test(value.trim());

async function expectOk(response, kind, id) {
  if (response.status === 404) {
    throw new NotFoundError(kind, id);
  }
  if (response.status === 401 || response.status === 403) {
    throw new ValidationError(`You do not have access to ${kind.toLowerCase()} ${id}.`);
  }
  if (!response.ok) {
    throw new Error(`Jira answered ${response.status} for ${kind.toLowerCase()} ${id}.`);
  }
  return response;
}

export async function getIssue(client, issueKey) {
  const response = await client.requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,project&properties=${PLACEMENT_PROPERTY}`,
    { headers: { Accept: "application/json" } },
  );
  const issue = await (await expectOk(response, "Work item", issueKey)).json();
  return {
    key: issue.key,
    summary: issue.fields?.summary || "",
    projectId: String(issue.fields.project.id),
    projectKey: issue.fields.project.key,
    rawPlacement: issue.properties?.[PLACEMENT_PROPERTY] ?? null,
  };
}

export async function setPlacement(client, issueKey, placement) {
  const response = await client.requestJira(
    route`/rest/api/3/issue/${issueKey}/properties/${PLACEMENT_PROPERTY}`,
    { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(placement) },
  );
  await expectOk(response, "Work item", issueKey);
}

export async function deletePlacement(client, issueKey) {
  const response = await client.requestJira(
    route`/rest/api/3/issue/${issueKey}/properties/${PLACEMENT_PROPERTY}`,
    { method: "DELETE" },
  );
  // 404 means there was no placement to remove.
  if (response.status !== 404) {
    await expectOk(response, "Work item", issueKey);
  }
}

export async function getProject(client, keyOrId) {
  const response = await client.requestJira(
    route`/rest/api/3/project/${keyOrId}`,
    { headers: { Accept: "application/json" } },
  );
  const project = await (await expectOk(response, "Project", keyOrId)).json();
  return { id: String(project.id), key: project.key, name: project.name };
}
