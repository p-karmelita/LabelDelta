import assert from "node:assert/strict";
import { test } from "node:test";

import { evaluate, gapReasons } from "../src/domain/compliance.js";

const grant = (overrides = {}) => ({
  id: "g1",
  licensee: "Aurora Media",
  territories: ["PL", "DE", "CZ"],
  channels: ["radio", "vod"],
  startsOn: "2026-01-01",
  endsOn: "2026-12-31",
  ...overrides,
});

const placement = (overrides = {}) => ({
  assetId: "a1",
  country: "PL",
  channel: "radio",
  broadcastDate: "2026-06-15",
  ...overrides,
});

const asset = (grants) => ({
  id: "a1",
  title: "Midnight Harbour",
  assetType: "music",
  rightsHolder: "Northline",
  grants,
});

test("a placement inside territory, channel, and window has no gap", () => {
  assert.deepEqual(gapReasons(grant(), placement()), []);
});

test("each miss is reported with its own reason", () => {
  assert.deepEqual(gapReasons(grant(), placement({ country: "US" })), ["territory"]);
  assert.deepEqual(gapReasons(grant(), placement({ channel: "tv" })), ["channel"]);
  assert.deepEqual(gapReasons(grant(), placement({ broadcastDate: "2025-12-31" })), [
    "before_window",
  ]);
  assert.deepEqual(gapReasons(grant(), placement({ broadcastDate: "2027-01-01" })), [
    "after_window",
  ]);
});

test("several misses are all reported", () => {
  assert.deepEqual(
    gapReasons(grant(), placement({ country: "US", channel: "tv", broadcastDate: "2027-03-01" })),
    ["territory", "channel", "after_window"],
  );
});

test("the first and last day of the window are covered", () => {
  assert.deepEqual(gapReasons(grant(), placement({ broadcastDate: "2026-01-01" })), []);
  assert.deepEqual(gapReasons(grant(), placement({ broadcastDate: "2026-12-31" })), []);
});

test("WORLD covers every country", () => {
  assert.deepEqual(gapReasons(grant({ territories: ["WORLD"] }), placement({ country: "JP" })), []);
});

test("one covering grant is enough, and the others are not listed as gaps of it", () => {
  const check = evaluate(
    asset([grant(), grant({ id: "g2", licensee: "Northline Direct", territories: ["US"] })]),
    placement(),
  );
  assert.equal(check.verdict, "covered");
  assert.equal(check.summary, "Covered by Aurora Media.");
  assert.deepEqual(check.matches.map((match) => match.id), ["g1"]);
  assert.deepEqual(check.gaps, [
    { grantId: "g2", licensee: "Northline Direct", reasons: ["territory"] },
  ]);
});

test("no grant on file is not covered", () => {
  const check = evaluate(asset([]), placement());
  assert.equal(check.verdict, "not_covered");
  assert.equal(check.summary, "No grant is on file for this asset.");
});

test("every grant missing is not covered and names each gap", () => {
  const check = evaluate(asset([grant()]), placement({ channel: "tv" }));
  assert.equal(check.verdict, "not_covered");
  assert.equal(check.summary, "Not covered. Every grant on file misses this placement.");
  assert.deepEqual(check.gaps, [{ grantId: "g1", licensee: "Aurora Media", reasons: ["channel"] }]);
  assert.deepEqual(check.asset, {
    id: "a1",
    title: "Midnight Harbour",
    assetType: "music",
    rightsHolder: "Northline",
  });
});
