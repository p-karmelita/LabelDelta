import { randomUUID } from "node:crypto";

import { MAX_GRANTS_PER_ASSET } from "../domain/constants.js";
import { NotFoundError, ValidationError } from "../domain/errors.js";
import { parseAsset, parseGrant, parseId } from "../domain/validation.js";

const PAGE_SIZE = 100;

const prefix = (projectId) => `catalog#${projectId}#asset#`;
const assetKey = (projectId, assetId) =>
  `${prefix(projectId)}${parseId(assetId, "Asset")}`;

const byTitle = (left, right) =>
  left.title.localeCompare(right.title, "en", { sensitivity: "base" });

/**
 * Rights catalog of one Jira project. Each asset is one record that carries
 * its grants, so a single strongly consistent read is enough for a check.
 *
 * `kvs` and `beginsWith` are injected so tests can run against a fake store.
 */
export function createCatalog({ kvs, beginsWith, newId = randomUUID }) {
  async function listAssets(projectId) {
    const assets = [];
    let cursor;
    do {
      let query = kvs
        .query()
        .where("key", beginsWith(prefix(projectId)))
        .limit(PAGE_SIZE);
      if (cursor) {
        query = query.cursor(cursor);
      }
      const page = await query.getMany();
      assets.push(...page.results.map((result) => result.value));
      cursor = page.nextCursor;
    } while (cursor);
    return assets.sort(byTitle);
  }

  async function getAsset(projectId, assetId) {
    const asset = await kvs.get(assetKey(projectId, assetId));
    if (!asset) {
      throw new NotFoundError("Asset", assetId);
    }
    return asset;
  }

  async function createAsset(projectId, input) {
    const asset = { id: newId(), ...parseAsset(input), grants: [] };
    await kvs.set(assetKey(projectId, asset.id), asset);
    return asset;
  }

  async function updateAsset(projectId, assetId, input) {
    const current = await getAsset(projectId, assetId);
    const asset = { ...current, ...parseAsset(input) };
    await kvs.set(assetKey(projectId, assetId), asset);
    return asset;
  }

  async function deleteAsset(projectId, assetId) {
    await getAsset(projectId, assetId);
    await kvs.delete(assetKey(projectId, assetId));
  }

  async function addGrant(projectId, assetId, input) {
    const grant = { id: newId(), ...parseGrant(input) };
    const current = await getAsset(projectId, assetId);
    if (current.grants.length >= MAX_GRANTS_PER_ASSET) {
      throw new ValidationError(
        `An asset can hold up to ${MAX_GRANTS_PER_ASSET} grants.`,
      );
    }
    const asset = { ...current, grants: [...current.grants, grant] };
    await kvs.set(assetKey(projectId, assetId), asset);
    return asset;
  }

  async function deleteGrant(projectId, assetId, grantId) {
    const current = await getAsset(projectId, assetId);
    const grants = current.grants.filter((grant) => grant.id !== grantId);
    if (grants.length === current.grants.length) {
      throw new NotFoundError("Grant", grantId);
    }
    const asset = { ...current, grants };
    await kvs.set(assetKey(projectId, assetId), asset);
    return asset;
  }

  return {
    listAssets,
    getAsset,
    createAsset,
    updateAsset,
    deleteAsset,
    addGrant,
    deleteGrant,
  };
}
