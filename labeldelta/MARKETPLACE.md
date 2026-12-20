# LabelDelta for Jira

Draft for publisher review. This document is not a listing or a submission receipt.

## Summary

Check whether music, video and image licenses cover the territory, channel and date of a planned release in Jira.

## Highlights

### Catch a licensing gap before approval

Record the intended use of an asset on a Jira work item. See which grant covers it or which condition fails. Choose whether a workflow transition requires a licensed placement.

### Find a channel covered by the same grant catalog

Keep the country and broadcast date fixed. When a channel falls outside the license, see which channels are covered. Test a proposed placement with Rovo before editing Jira.

### Follow dependencies across a release

Review up to eight related Jira work items with Teamwork Graph. Use the same checks in Rovo Studio or through the LabelDelta MCP tools. Missing placements and incomplete results stay visible.

## Reviewer walkthrough

Use the demo catalog and two linked issues in a disposable project. Follow [the demo](README.md#try-it). Capture screenshots of the uncovered TV placement, covered radio alternative and linked work review with synthetic data. Confirm that removing a grant changes the next check. The catalog records the team's interpretation of its rights and provides no legal advice.

## Data and access for publisher review

| Permission | Purpose |
| --- | --- |
| `read:jira-work` | Read projects, Jira work items and placement properties. Workflow validators run as the app. |
| `write:jira-work` | Save or remove a placement property as the Jira user. |
| `storage:app` | Store project catalogs, rights holders, licensees and grant terms in Forge KVS. |
| `read:graph:issue:jira` | Find related issue IDs as the caller. No graph records are written. |

Project tab users can edit the catalog. Jira properties are visible to users with issue access. The app does not persist graph responses or verdicts. Rovo and authorized MCP clients can receive titles, placement details and licensing data. Review site policies before enabling third-party clients. Deleting a catalog asset does not erase Jira placements. Remove saved placements separately.

## Publication checklist

- Confirm publisher identity, partner access, support contact, pricing, privacy policy, retention and deletion commitments, terms and security disclosures.
- Verify the production build, screenshots, support links and permissions in a test installation. Confirm whether the publisher permits project-wide catalog editing.
- After production authorization, follow [Forge Marketplace listing](https://developer.atlassian.com/platform/marketplace/listing-forge-apps/). Use the existing Forge app ID.
- Submit for review in the Marketplace partner account. Copy the actual review ticket or published listing URL into the competition submission. A repository, development installation or distribution link does not qualify.
