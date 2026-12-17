import assert from "node:assert/strict";
import { test } from "node:test";

import { MAX_GRANTS_PER_ASSET } from "../src/domain/constants.js";
import { createCatalog } from "../src/storage/catalog.js";
import { beginsWith, fakeKvs } from "./fakes.js";

function setup() {
  let next = 0;
  const kvs = fakeKvs();
  const catalog = createCatalog({ kvs, beginsWith, newId: () => `id-${++next}` });
  return { kvs, catalog };
}

const ASSET = { title: "Midnight Harbour", assetType: "music", rightsHolder: "Northline" };
const GRANT = {
  licensee: "Aurora Media",
  territories: ["PL", "DE"],
  channels: ["radio"],
  startsOn: "2026-01-01",
  endsOn: "2026-12-31",
};

test("an asset is created with no grants and read back", async () => {
  const { catalog } = setup();
  const created = await catalog.createAsset("10000", ASSET);
  assert.deepEqual(created, { id: "id-1", ...ASSET, grants: [] });
  assert.deepEqual(await catalog.getAsset("10000", "id-1"), created);
});

test("editing an asset keeps its ID and grants", async () => {
  const { catalog } = setup();
  const { id } = await catalog.createAsset("10000", ASSET);
  await catalog.addGrant("10000", id, GRANT);
  const updated = await catalog.updateAsset("10000", id, { ...ASSET, title: "Midnight Harbour (Edit)" });
  assert.equal(updated.id, id);
  assert.equal(updated.title, "Midnight Harbour (Edit)");
  assert.equal(updated.grants.length, 1);
});

test("grants are added and removed on their asset", async () => {
  const { catalog } = setup();
  const { id } = await catalog.createAsset("10000", ASSET);
  const withGrant = await catalog.addGrant("10000", id, GRANT);
  assert.deepEqual(withGrant.grants, [{ id: "id-2", ...GRANT }]);
  const without = await catalog.deleteGrant("10000", id, "id-2");
  assert.deepEqual(without.grants, []);
  await assert.rejects(catalog.deleteGrant("10000", id, "id-2"), /Grant id-2 was not found/);
});

test("invalid input is rejected before anything is stored", async () => {
  const { kvs, catalog } = setup();
  await assert.rejects(catalog.createAsset("10000", { ...ASSET, title: " " }), /Title cannot be blank/);
  assert.equal(kvs.data.size, 0);
  const { id } = await catalog.createAsset("10000", ASSET);
  await assert.rejects(
    catalog.addGrant("10000", id, { ...GRANT, endsOn: "2025-01-01" }),
    /End date is before/,
  );
  assert.deepEqual((await catalog.getAsset("10000", id)).grants, []);
});

test("an asset holds at most the grant limit", async () => {
  const { catalog } = setup();
  const { id } = await catalog.createAsset("10000", ASSET);
  for (let count = 0; count < MAX_GRANTS_PER_ASSET; count += 1) {
    await catalog.addGrant("10000", id, GRANT);
  }
  await assert.rejects(catalog.addGrant("10000", id, GRANT), /up to 100 grants/);
});

test("deleting an asset removes it, and a missing asset is reported", async () => {
  const { catalog } = setup();
  const { id } = await catalog.createAsset("10000", ASSET);
  await catalog.deleteAsset("10000", id);
  await assert.rejects(catalog.getAsset("10000", id), { name: "NotFoundError" });
  await assert.rejects(catalog.deleteAsset("10000", id), { name: "NotFoundError" });
  await assert.rejects(catalog.addGrant("10000", id, GRANT), { name: "NotFoundError" });
});

test("each project has its own catalog", async () => {
  const { catalog } = setup();
  const { id } = await catalog.createAsset("10000", ASSET);
  await catalog.createAsset("10001", { ...ASSET, title: "Other project" });
  // 1000 shares a prefix with 10000 and 10001 and must still see nothing.
  assert.deepEqual(await catalog.listAssets("1000"), []);
  assert.deepEqual((await catalog.listAssets("10000")).map((asset) => asset.title), ["Midnight Harbour"]);
  await assert.rejects(catalog.getAsset("10001", id), { name: "NotFoundError" });
});

test("an asset ID cannot carry storage key characters", async () => {
  const { catalog } = setup();
  await assert.rejects(catalog.getAsset("10000", "x#asset#y"), /not a valid ID/);
  await assert.rejects(catalog.deleteAsset("10000", ""), /not a valid ID/);
});

test("listing reads every page and sorts by title", async () => {
  const { catalog } = setup();
  for (let index = 0; index < 230; index += 1) {
    await catalog.createAsset("10000", { ...ASSET, title: `Track ${String(229 - index).padStart(3, "0")}` });
  }
  const assets = await catalog.listAssets("10000");
  assert.equal(assets.length, 230);
  assert.equal(assets[0].title, "Track 000");
  assert.equal(assets[229].title, "Track 229");
});
