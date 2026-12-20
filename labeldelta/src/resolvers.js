import api from "@forge/api";
import Resolver from "@forge/resolver";

import { META } from "./domain/constants.js";
import { isExpected, ValidationError } from "./domain/errors.js";
import { parsePlacement } from "./domain/validation.js";
import { deletePlacement, setPlacement } from "./jira/issues.js";
import { checkIssue, checkPlacement, listPlacements } from "./services.js";
import { catalog } from "./storage/forgeCatalog.js";
import { DEMO_CATALOG } from "./storage/demo.js";
import { reviewRelease } from "./release.js";

const resolver = new Resolver();

// Expected failures travel as data so the UI can show the message as written.
// Anything else is logged and rethrown.
function define(name, handler) {
  resolver.define(name, async (request) => {
    try {
      return { ok: true, data: await handler(request) };
    } catch (error) {
      if (isExpected(error)) {
        return { ok: false, error: error.message };
      }
      console.error(`Resolver ${name} failed`, error);
      throw error;
    }
  });
}

// Project and work item always come from the Forge context, never from the
// payload, so a caller cannot reach another project's catalog.
function projectOf({ context }) {
  const project = context?.extension?.project;
  if (!project?.id) {
    throw new ValidationError("Open LabelDelta from a Jira project.");
  }
  return { id: String(project.id), key: project.key };
}

function issueKeyOf({ context }) {
  const key = context?.extension?.issue?.key;
  if (!key) {
    throw new ValidationError("Open License check from a work item.");
  }
  return key;
}

const assetOptions = (assets) =>
  assets.map(({ id, title, assetType }) => ({ id, title, assetType }));

define("getCatalog", async (request) => {
  const project = projectOf(request);
  return { meta: META, project, assets: await catalog.listAssets(project.id) };
});

define("createAsset", (request) =>
  catalog.createAsset(projectOf(request).id, request.payload.asset),
);

define("updateAsset", (request) =>
  catalog.updateAsset(projectOf(request).id, request.payload.assetId, request.payload.asset),
);

define("deleteAsset", async (request) => {
  await catalog.deleteAsset(projectOf(request).id, request.payload.assetId);
  return { assetId: request.payload.assetId };
});

define("addGrant", (request) =>
  catalog.addGrant(projectOf(request).id, request.payload.assetId, request.payload.grant),
);

define("deleteGrant", (request) =>
  catalog.deleteGrant(projectOf(request).id, request.payload.assetId, request.payload.grantId),
);

define("loadDemoCatalog", async (request) => {
  const { id } = projectOf(request);
  if ((await catalog.listAssets(id)).length) {
    throw new ValidationError("The demo catalog can only be loaded into an empty catalog.");
  }
  const assets = [];
  for (const { grants, ...asset } of DEMO_CATALOG) {
    let saved = await catalog.createAsset(id, asset);
    for (const grant of grants) {
      saved = await catalog.addGrant(id, saved.id, grant);
    }
    assets.push(saved);
  }
  return assets;
});

define("listPlacements", (request) =>
  listPlacements(api.asUser(), projectOf(request).id),
);

define("reviewRelease", (request) => reviewRelease(api.asUser(), issueKeyOf(request)));

define("getIssueCheck", async (request) => {
  const project = projectOf(request);
  const [{ placement, check }, assets] = await Promise.all([
    checkIssue(api.asUser(), issueKeyOf(request)),
    catalog.listAssets(project.id),
  ]);
  return { meta: META, assets: assetOptions(assets), placement, check };
});

define("savePlacement", async (request) => {
  const project = projectOf(request);
  const placement = parsePlacement(request.payload.placement);
  // Fails with "Asset ... was not found" before anything is written.
  await catalog.getAsset(project.id, placement.assetId);
  // As the user, so Jira enforces the edit permission on the work item.
  await setPlacement(api.asUser(), issueKeyOf(request), placement);
  return { placement, check: await checkPlacement(project.id, placement) };
});

define("clearPlacement", async (request) => {
  await deletePlacement(api.asUser(), issueKeyOf(request));
  return { placement: null, check: null };
});

export const handler = resolver.getDefinitions();
