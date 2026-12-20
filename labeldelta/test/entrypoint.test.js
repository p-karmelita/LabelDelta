import assert from "node:assert/strict";
import test from "node:test";
import { kvs } from "@forge/kvs";
import { handler } from "../src/index.js";
import { fakeKvs } from "./fakes.js";

test("project page loads an empty rights catalog through Forge", async (t) => {
  t.mock.method(kvs, "query", fakeKvs().query);
  const project = { id: "10000", key: "CLSD" };
  const result = await handler({
    call: { functionKey: "getCatalog" },
    context: { extension: { project } },
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data.project, project);
  assert.deepEqual(result.data.assets, []);
  assert.ok(result.data.meta);
});

test("Forge entry point dispatches getCatalog through the installed resolver", async () => {
  const result = await handler({ call: { functionKey: "getCatalog" }, context: {} });
  assert.deepEqual(result, { ok: false, error: "Open LabelDelta from a Jira project." });
});
