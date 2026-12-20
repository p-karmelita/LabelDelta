import api from "@forge/api";

import { checkIssue, describePlacement } from "./services.js";

const pass = { result: true };
const fail = (errorMessage) => ({ result: false, errorMessage });

async function validate(args, { requirePlacement }) {
  const issueKey = args?.issue?.key;
  const missing = fail(
    "LabelDelta: this work item has no placement. Add one in License check, then try again.",
  );
  // On the create transition the work item does not exist yet.
  if (!issueKey) {
    return requirePlacement ? missing : pass;
  }

  try {
    // No user is attached to a validator call, so this reads as the app.
    const { check } = await checkIssue(api.asApp(), issueKey);
    if (!check) {
      return requirePlacement ? missing : pass;
    }
    if (check.verdict === "covered") {
      return pass;
    }
    return fail(`LabelDelta: ${describePlacement(check)} ${check.summary}`.replace(/\s+/g, " "));
  } catch (error) {
    // This is a compliance gate. If the check cannot run, the transition waits.
    console.error(`License validator failed for ${issueKey}`, error);
    return fail("LabelDelta could not verify the license for this work item. Try again.");
  }
}

/** Blocks unless the work item has a placement and a grant covers it. */
export const validateLicenseRequired = (args) =>
  validate(args, { requirePlacement: true });

/** Blocks only when a placement is set and no grant covers it. */
export const validateLicenseIfSet = (args) =>
  validate(args, { requirePlacement: false });
