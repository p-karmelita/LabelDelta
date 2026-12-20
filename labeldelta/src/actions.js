import api from "@forge/api";

import { REASON_TEXT } from "./domain/constants.js";
import { isExpected, NotFoundError, ValidationError } from "./domain/errors.js";
import { parsePlacement } from "./domain/validation.js";
import { getProject, isIssueKey, isProjectRef } from "./jira/issues.js";
import { checkIssue, checkPlacement, listPlacements } from "./services.js";
import { catalog } from "./storage/forgeCatalog.js";
import { reviewRelease } from "./release.js";

// Rovo actions. All of them only read. Inputs are extracted by a model and can
// be wrong, so nothing here trusts them for access: the project is always
// resolved through Jira as the calling user, which fails if they cannot see it.

function action(name, handler) {
  return async (payload) => {
    try {
      return await handler(payload || {});
    } catch (error) {
      if (isExpected(error)) {
        return { error: error.message };
      }
      console.error(`Action ${name} failed`, error);
      return { error: "LabelDelta could not complete this request." };
    }
  };
}

async function resolveProject(payload) {
  const named = isProjectRef(payload.projectKey)
    ? payload.projectKey.trim().toUpperCase()
    : null;
  const current = payload.context?.jira?.projectId;
  const reference = named || (current != null ? String(current) : null);
  if (!reference) {
    throw new ValidationError(
      "Which Jira project? Give its project key, or ask from a work item in that project.",
    );
  }
  return getProject(api.asUser(), reference);
}

function findAsset(assets, query) {
  const wanted = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!wanted) {
    throw new ValidationError("Name the asset to check.");
  }
  const exact = assets.filter(
    (asset) => asset.id === query.trim() || asset.title.toLowerCase() === wanted,
  );
  const found = exact.length
    ? exact
    : assets.filter((asset) => asset.title.toLowerCase().includes(wanted));
  if (found.length === 1) {
    return found[0];
  }
  const titles = (found.length ? found : assets)
    .slice(0, 20)
    .map((asset) => asset.title)
    .join(", ");
  if (found.length > 1) {
    throw new ValidationError(`More than one asset matches "${query}": ${titles}.`);
  }
  throw new NotFoundError("Asset", `"${query}"${titles ? ` (catalog has: ${titles})` : ""}`);
}

function present(check) {
  return {
    verdict: check.verdict,
    alternativeChannels: check.alternativeChannels || [],
    summary: check.summary,
    asset: check.asset?.title ?? null,
    placement: check.placement,
    coveredBy: check.matches.map((grant) => grant.licensee),
    gaps: check.gaps.map((gap) => ({
      licensee: gap.licensee,
      reasons: gap.reasons.map((reason) => REASON_TEXT[reason]),
    })),
  };
}

export const checkPlacementAction = action("check-placement", async (payload) => {
  const project = await resolveProject(payload);
  const asset = findAsset(await catalog.listAssets(project.id), payload.asset);
  const placement = parsePlacement({
    assetId: asset.id,
    country: payload.country,
    channel: payload.channel,
    broadcastDate: payload.broadcastDate,
  });
  return { project: project.key, ...present(await checkPlacement(project.id, placement)) };
});

function resolveIssueKey(payload) {
  const current = payload.context?.jira?.issueKey;
  const issueKey = isIssueKey(payload.issueKey)
    ? payload.issueKey.trim().toUpperCase()
    : isIssueKey(current)
      ? current
      : null;
  if (!issueKey) {
    throw new ValidationError("Which work item? Give its key, for example MEDIA-12.");
  }
  return issueKey;
}

export const reviewReleaseAction = action("review-release", (payload) => {
  if (payload.issueKey && !isIssueKey(payload.issueKey)) {
    throw new ValidationError("Provide a valid work item key, for example MEDIA-12.");
  }
  return reviewRelease(api.asUser(), resolveIssueKey(payload));
});

export const checkWorkItemAction = action("check-work-item", async (payload) => {
  const { issue, check } = await checkIssue(api.asUser(), resolveIssueKey(payload));
  if (!check) {
    return {
      workItem: issue.key,
      verdict: "no_placement",
      summary: "No placement is saved on this work item. Add one in License check.",
    };
  }
  return { workItem: issue.key, title: issue.summary, ...present(check) };
});

export const listCatalogAction = action("list-catalog", async (payload) => {
  const project = await resolveProject(payload);
  const assets = await catalog.listAssets(project.id);
  return {
    project: project.key,
    assets: assets.map((asset) => ({
      title: asset.title,
      type: asset.assetType,
      rightsHolder: asset.rightsHolder,
      grants: asset.grants.map(({ licensee, territories, channels, startsOn, endsOn }) => ({
        licensee,
        territories,
        channels,
        startsOn,
        endsOn,
      })),
    })),
  };
});

export const listPlacementsAction = action("list-placements", async (payload) => {
  const project = await resolveProject(payload);
  const { rows, truncated } = await listPlacements(api.asUser(), project.id);
  const wanted = payload.onlyUncovered
    ? rows.filter((row) => row.check.verdict !== "covered")
    : rows;
  return {
    project: project.key,
    truncated,
    workItems: wanted.map((row) => ({
      workItem: row.key,
      title: row.summary,
      status: row.status,
      ...present(row.check),
    })),
  };
});
