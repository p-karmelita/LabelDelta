import assert from "node:assert/strict";
import { test } from "node:test";

import { ValidationError } from "../src/domain/errors.js";
import { parseAsset, parseGrant, parsePlacement } from "../src/domain/validation.js";

const grant = (overrides = {}) => ({
  licensee: "Aurora Media",
  territories: ["PL"],
  channels: ["radio"],
  startsOn: "2026-01-01",
  endsOn: "2026-12-31",
  ...overrides,
});

const rejects = (work, pattern) => assert.throws(work, { name: "ValidationError", message: pattern });

test("asset text is trimmed and the type is checked", () => {
  assert.deepEqual(
    parseAsset({ title: "  Evening Cut ", assetType: "video", rightsHolder: " Frame & Co " }),
    { title: "Evening Cut", assetType: "video", rightsHolder: "Frame & Co" },
  );
  rejects(() => parseAsset({ title: "  ", assetType: "video", rightsHolder: "x" }), /Title cannot be blank/);
  rejects(() => parseAsset({ title: "x", assetType: "podcast", rightsHolder: "x" }), /Asset type must be one of/);
  rejects(() => parseAsset({ title: "x".repeat(161), assetType: "video", rightsHolder: "x" }), /160 characters/);
  rejects(() => parseAsset(undefined), /Title cannot be blank/);
});

test("territories are upper-cased, de-duplicated, and limited to WORLD or two letters", () => {
  assert.deepEqual(parseGrant(grant({ territories: [" pl", "DE", "PL", "world"] })).territories, [
    "PL",
    "DE",
    "WORLD",
  ]);
  assert.deepEqual(parseGrant(grant({ territories: "pl, de" })).territories, ["PL", "DE"]);
  rejects(() => parseGrant(grant({ territories: ["POL"] })), /two-letter code, got "POL"/);
  rejects(() => parseGrant(grant({ territories: [] })), /At least one territory/);
});

test("channels are de-duplicated and must be known", () => {
  assert.deepEqual(parseGrant(grant({ channels: ["tv", "TV", "vod"] })).channels, ["tv", "vod"]);
  rejects(() => parseGrant(grant({ channels: ["cinema"] })), /Channel must be one of/);
  rejects(() => parseGrant(grant({ channels: [] })), /At least one channel/);
});

test("dates must be real calendar dates in YYYY-MM-DD", () => {
  rejects(() => parseGrant(grant({ startsOn: "2026-02-31" })), /Start date must be a date/);
  rejects(() => parseGrant(grant({ endsOn: "31.12.2026" })), /End date must be a date/);
  rejects(() => parseGrant(grant({ endsOn: 20261231 })), /End date must be a date/);
  assert.equal(parseGrant(grant({ startsOn: "2028-02-29", endsOn: "2028-03-01" })).startsOn, "2028-02-29");
});

test("a grant cannot end before it starts, but may last one day", () => {
  rejects(() => parseGrant(grant({ startsOn: "2026-06-02", endsOn: "2026-06-01" })), /End date is before/);
  assert.equal(parseGrant(grant({ startsOn: "2026-06-01", endsOn: "2026-06-01" })).endsOn, "2026-06-01");
});

test("placement is normalised and keeps only its four fields", () => {
  assert.deepEqual(
    parsePlacement({
      assetId: "3f2a-01",
      country: " de ",
      channel: "TV",
      broadcastDate: "2026-07-01",
      verdict: "covered",
    }),
    { assetId: "3f2a-01", country: "DE", channel: "tv", broadcastDate: "2026-07-01" },
  );
  rejects(() => parsePlacement({ assetId: "a", country: "WORLD", channel: "tv", broadcastDate: "2026-07-01" }), /two-letter code/);
  rejects(() => parsePlacement({ assetId: "a#b", country: "DE", channel: "tv", broadcastDate: "2026-07-01" }), /not a valid ID/);
  rejects(() => parsePlacement(null), /not a valid ID/);
  assert.ok(new ValidationError("x") instanceof Error);
});
