// Workflow validators and Rovo actions, wired to the real modules with
// Forge KVS and the Jira API replaced by in-memory fakes.
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

import api from "@forge/api";
import { kvs } from "@forge/kvs";

import {
  checkPlacementAction,
  checkWorkItemAction,
  listCatalogAction,
  listPlacementsAction,
} from "../src/actions.js";
import { catalog } from "../src/storage/forgeCatalog.js";
import { validateLicenseIfSet, validateLicenseRequired } from "../src/validators.js";
import { fakeJira, fakeKvs } from "./fakes.js";

const PROJECT = "10000";
let jira;
let harbour;

beforeEach(async () => {
  mock.restoreAll();
  const store = fakeKvs();
  for (const method of ["get", "set", "delete", "query"]) {
    mock.method(kvs, method, store[method]);
  }
  jira = fakeJira({
    projects: { [PROJECT]: "MEDIA", 10001: "OTHER" },
    issues: {
      "MEDIA-1": { summary: "Radio spot, Poland", projectId: PROJECT },
      "MEDIA-2": { summary: "TV spot, US", projectId: PROJECT },
      "MEDIA-3": { summary: "No media here", projectId: PROJECT },
      "MEDIA-4": { summary: "Edited by hand", projectId: PROJECT, placement: { country: "Poland" } },
      "OTHER-1": { summary: "Other project", projectId: "10001" },
    },
  });
  mock.method(api, "asApp", () => jira);
  mock.method(api, "asUser", () => jira);
  mock.method(console, "error", () => {});

  harbour = await catalog.createAsset(PROJECT, {
    title: "Midnight Harbour",
    assetType: "music",
    rightsHolder: "Northline",
  });
  await catalog.addGrant(PROJECT, harbour.id, {
    licensee: "Aurora Media",
    territories: ["PL", "DE", "CZ"],
    channels: ["radio", "vod"],
    startsOn: "2026-01-01",
    endsOn: "2026-12-31",
  });
  jira.issues["MEDIA-1"].placement = {
    assetId: harbour.id,
    country: "PL",
    channel: "radio",
    broadcastDate: "2026-06-15",
  };
  jira.issues["MEDIA-2"].placement = {
    assetId: harbour.id,
    country: "US",
    channel: "tv",
    broadcastDate: "2026-06-15",
  };
});

const transition = (key) => ({ issue: { key } });

test("a covered placement passes both validators", async () => {
  assert.deepEqual(await validateLicenseRequired(transition("MEDIA-1")), { result: true });
  assert.deepEqual(await validateLicenseIfSet(transition("MEDIA-1")), { result: true });
});

test("an uncovered placement is blocked by both validators, with the reason", async () => {
  for (const validate of [validateLicenseRequired, validateLicenseIfSet]) {
    const outcome = await validate(transition("MEDIA-2"));
    assert.equal(outcome.result, false);
    assert.equal(
      outcome.errorMessage,
      "LabelDelta: Midnight Harbour, tv in US on 2026-06-15. Not covered. Every grant on file misses this placement.",
    );
  }
});

test("a work item without a placement passes only the lenient validator", async () => {
  assert.deepEqual(await validateLicenseIfSet(transition("MEDIA-3")), { result: true });
  const strict = await validateLicenseRequired(transition("MEDIA-3"));
  assert.equal(strict.result, false);
  assert.match(strict.errorMessage, /has no placement/);
});

test("the create transition, with no work item yet, follows the same rule", async () => {
  assert.deepEqual(await validateLicenseIfSet({}), { result: true });
  assert.equal((await validateLicenseRequired({})).result, false);
});

test("a placement that is not valid is blocked, never treated as absent", async () => {
  for (const validate of [validateLicenseRequired, validateLicenseIfSet]) {
    const outcome = await validate(transition("MEDIA-4"));
    assert.equal(outcome.result, false);
    assert.match(outcome.errorMessage, /is not valid/);
  }
});

test("a placement whose asset was deleted is blocked", async () => {
  await catalog.deleteAsset(PROJECT, harbour.id);
  const outcome = await validateLicenseIfSet(transition("MEDIA-1"));
  assert.equal(outcome.result, false);
  assert.match(outcome.errorMessage, /no longer in the catalog/);
});

test("a grant that ends before the broadcast date stops covering it", async () => {
  jira.issues["MEDIA-1"].placement.broadcastDate = "2027-01-01";
  const outcome = await validateLicenseRequired(transition("MEDIA-1"));
  assert.equal(outcome.result, false);
});

test("when Jira cannot be read the validators block instead of passing", async () => {
  mock.method(api, "asApp", () => ({
    requestJira: async () => ({ status: 500, ok: false, json: async () => ({}) }),
  }));
  for (const validate of [validateLicenseRequired, validateLicenseIfSet]) {
    const outcome = await validate(transition("MEDIA-1"));
    assert.equal(outcome.result, false);
    assert.match(outcome.errorMessage, /could not verify/);
  }
});

test("check-work-item reports the verdict and each gap in words", async () => {
  const covered = await checkWorkItemAction({ issueKey: "media-1" });
  assert.equal(covered.verdict, "covered");
  assert.deepEqual(covered.coveredBy, ["Aurora Media"]);

  const missed = await checkWorkItemAction({ issueKey: "MEDIA-2" });
  assert.equal(missed.verdict, "not_covered");
  assert.deepEqual(missed.gaps, [
    {
      licensee: "Aurora Media",
      reasons: ["Territory is outside this grant.", "Channel is not included."],
    },
  ]);
});

test("check-work-item falls back to the work item in view when the input is unusable", async () => {
  const fromContext = await checkWorkItemAction({
    issueKey: "the current one",
    context: { jira: { issueKey: "MEDIA-1" } },
  });
  assert.equal(fromContext.workItem, "MEDIA-1");
  assert.equal((await checkWorkItemAction({ issueKey: "MEDIA-3" })).verdict, "no_placement");
  assert.match((await checkWorkItemAction({})).error, /Which work item/);
  assert.match((await checkWorkItemAction({ issueKey: "MEDIA-999" })).error, /was not found/);
});

test("check-placement finds the asset by title and checks without saving", async () => {
  const before = jira.calls.length;
  const result = await checkPlacementAction({
    asset: "midnight",
    country: "de",
    channel: "VOD",
    broadcastDate: "2026-03-01",
    projectKey: "media",
  });
  assert.equal(result.verdict, "covered");
  assert.equal(result.project, "MEDIA");
  assert.deepEqual(jira.calls.slice(before), ["GET /rest/api/3/project/MEDIA"]);
});

test("check-placement explains bad input instead of guessing", async () => {
  const base = { asset: "Midnight Harbour", country: "DE", channel: "vod", broadcastDate: "2026-03-01" };
  const inProject = { context: { jira: { projectId: 10000 } } };
  assert.match((await checkPlacementAction(base)).error, /Which Jira project/);
  assert.match((await checkPlacementAction({ ...base, ...inProject, country: "Germany" })).error, /two-letter code/);
  assert.match((await checkPlacementAction({ ...base, ...inProject, broadcastDate: "next week" })).error, /YYYY-MM-DD/);
  assert.match((await checkPlacementAction({ ...base, ...inProject, asset: "Sunrise" })).error, /catalog has: Midnight Harbour/);
  assert.match((await checkPlacementAction({ ...base, projectKey: "NOPE" })).error, /Project NOPE was not found/);
});

test("a project's catalog is not visible from another project", async () => {
  const other = await listCatalogAction({ projectKey: "OTHER" });
  assert.deepEqual(other, { project: "OTHER", assets: [] });
  const media = await listCatalogAction({ projectKey: "MEDIA" });
  assert.equal(media.assets[0].title, "Midnight Harbour");
  assert.equal(media.assets[0].grants[0].licensee, "Aurora Media");
});

test("list-placements checks every placed work item and can keep only the uncovered", async () => {
  const all = await listPlacementsAction({ projectKey: "MEDIA" });
  assert.deepEqual(
    all.workItems.map((item) => [item.workItem, item.verdict]),
    [
      ["MEDIA-1", "covered"],
      ["MEDIA-2", "not_covered"],
      ["MEDIA-4", "not_covered"],
    ],
  );
  const risky = await listPlacementsAction({ projectKey: "MEDIA", onlyUncovered: true });
  assert.deepEqual(risky.workItems.map((item) => item.workItem), ["MEDIA-2", "MEDIA-4"]);
});
