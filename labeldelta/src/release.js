import { getAppContext } from "@forge/api";
import { REASON_TEXT } from "./domain/constants.js";
import { checkIssue } from "./services.js";

const QUERY = `
  query LabelDelta_release($id: ID!, $limit: Int!) {
    jiraWorkItemHierarchy(id: $id, first: $limit) {
      edges { node { ... on JiraWorkItem { id } } }
      pageInfo { hasNextPage }
    }
  }
`;
const LIMIT = 8;

function summarize({ issue, check }) {
  return {
    workItem: issue.key,
    title: issue.summary,
    verdict: check?.verdict ?? "no_placement",
    summary: check?.summary ?? "No placement saved.",
    asset: check?.asset?.title ?? null,
    placement: check?.placement ?? null,
    alternativeChannels: check?.alternativeChannels ?? [],
    gaps: check?.gaps.map(({ licensee, reasons }) => ({
      licensee,
      reasons: reasons.map((reason) => REASON_TEXT[reason]),
    })) ?? [],
  };
}

function installationSite() {
  const contexts = getAppContext().installation?.contexts ?? [];
  const sites = new Set(contexts.map((context) => context.cloudId).filter(Boolean));
  return sites.size === 1 ? [...sites][0] : null;
}

// Resolve both the root and every graph result through Jira as the caller.
// Never accept a cloud ID, an ARI or a project ID from a model.
export async function reviewRelease(client, issueKey, getSite = installationSite) {
  const root = await checkIssue(client, issueKey);
  const source = summarize(root);
  const unavailable = { source, related: [], graph: "unavailable" };
  let connection;
  let prefix;
  let partial;
  try {
    const site = getSite();
    if (!site || !/^\d+$/.test(root.issue.id)) return unavailable;
    prefix = `ari:cloud:jira:${site}:issue/`;
    const response = await client.requestTeamworkGraph(QUERY, {
      id: prefix + root.issue.id,
      limit: LIMIT,
    });
    if (!response.ok) return unavailable;
    const { data, errors } = await response.json();
    connection = data?.jiraWorkItemHierarchy;
    if (!Array.isArray(connection?.edges)) return unavailable;
    partial = !!errors?.length || connection.pageInfo?.hasNextPage !== false;
  } catch {
    return unavailable;
  }

  const ids = new Set();
  for (const edge of connection.edges) {
    const ari = edge?.node?.id;
    const id = typeof ari === "string" && ari.startsWith(prefix) ? ari.slice(prefix.length) : "";
    if (!/^\d+$/.test(id)) {
      partial = true;
    } else if (id !== String(root.issue.id)) {
      ids.add(id);
    }
  }
  if (ids.size > LIMIT) partial = true;
  const results = await Promise.allSettled(
    [...ids].slice(0, LIMIT).map((id) => checkIssue(client, id)),
  );
  const related = [];
  for (const result of results) {
    if (result.status === "fulfilled") related.push(summarize(result.value));
    else partial = true;
  }
  return { source, related, graph: partial ? "partial" : "visible" };
}
