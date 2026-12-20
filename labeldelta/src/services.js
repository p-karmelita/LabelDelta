import { evaluate, unresolved } from "./domain/compliance.js";
import { NotFoundError, ValidationError } from "./domain/errors.js";
import { parsePlacement } from "./domain/validation.js";
import { getIssue, searchPlacements } from "./jira/issues.js";
import { catalog } from "./storage/forgeCatalog.js";

const MISSING_ASSET = "The asset for this placement is no longer in the catalog.";
const INVALID_PLACEMENT =
  "The placement saved on this work item is not valid. Save it again in License check.";

// The property is plain issue data that anyone with edit rights can change
// through the Jira API, so it is validated again on every read.
function readPlacement(raw) {
  if (raw == null) {
    return { placement: null, invalid: false };
  }
  try {
    return { placement: parsePlacement(raw), invalid: false };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { placement: null, invalid: true };
    }
    throw error;
  }
}

/** Check a validated placement against the project's catalog. */
export async function checkPlacement(projectId, placement) {
  let asset;
  try {
    asset = await catalog.getAsset(projectId, placement.assetId);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return unresolved(placement, MISSING_ASSET);
    }
    throw error;
  }
  return evaluate(asset, placement);
}

/** Live check of the placement saved on one work item. `check` is null when none is saved. */
export async function checkIssue(client, issueKey) {
  const issue = await getIssue(client, issueKey);
  const { placement, invalid } = readPlacement(issue.rawPlacement);
  let check = null;
  if (invalid) {
    check = unresolved(null, INVALID_PLACEMENT);
  } else if (placement) {
    check = await checkPlacement(issue.projectId, placement);
  }
  return {
    issue: {
      id: issue.id,
      key: issue.key,
      summary: issue.summary,
      projectId: issue.projectId,
      projectKey: issue.projectKey,
    },
    placement,
    check,
  };
}

/** Live check of every work item in the project that carries a placement. */
export async function listPlacements(client, projectId) {
  const [{ issues, truncated }, assets] = await Promise.all([
    searchPlacements(client, projectId),
    catalog.listAssets(projectId),
  ]);
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  const rows = issues.map((issue) => {
    const { placement, invalid } = readPlacement(issue.rawPlacement);
    let check;
    if (invalid || !placement) {
      check = unresolved(null, INVALID_PLACEMENT);
    } else {
      const asset = assetsById.get(placement.assetId);
      check = asset ? evaluate(asset, placement) : unresolved(placement, MISSING_ASSET);
    }
    return { key: issue.key, summary: issue.summary, status: issue.status, check };
  });
  return { rows, truncated };
}

/** One line that names what was checked, for messages outside the panel. */
export function describePlacement(check) {
  const { placement, asset } = check;
  if (!placement) {
    return "";
  }
  const title = asset ? asset.title : "Unknown asset";
  return `${title}, ${placement.channel} in ${placement.country} on ${placement.broadcastDate}.`;
}
