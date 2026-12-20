# LabelDelta

Jira Forge app that compares a planned media placement with the license that covers it.

A team keeps a rights catalog per Jira project: licensed assets (music, video, stills) and the grants that license them. A work item records a placement: which asset, in which country, on which channel, on which date. LabelDelta says whether a grant on file covers that placement and, when none does, why each grant misses.

## What it adds to Jira

| Where | What |
| --- | --- |
| Project tab **LabelDelta**, **Rights catalog** | Add, edit, and delete assets and their grants. |
| Project tab **LabelDelta**, **Placements** | Every work item in the project that has a placement, with a live verdict. |
| Work item, **Apps**, **License check** | Set the placement and see the verdict. |
| Workflow editor, validators | Two validators that block a transition when the placement is not licensed. |
| JQL | `placementAsset`, `placementCountry`, `placementChannel`, `placementDate`. |
| Rovo | **LabelDelta Rights Advisor** and the reusable **review-media-release** skill. |
| MCP | Five read-only tools for Rovo Studio and enabled external clients. |
| Teamwork Graph | Review related Jira items from **License check** or the **review-release** tool. |

The verdict is never stored. The panel, the Placements tab, the validators, and the Rovo actions all compute it from the current catalog, so a grant that is edited or removed changes the answer everywhere at once.

## Requirements

- Node.js 22 or 24
- Forge CLI: `npm install -g @forge/cli`
- An Atlassian API token with the Forge app scopes, created at https://id.atlassian.com/manage-profile/security/api-tokens

## First run

From this directory:

```powershell
npm install
forge login
forge register
forge deploy
forge install --demo-site --product Jira
forge install list
forge tunnel
```

`forge register` replaces the app id in `manifest.yml`. Run it once, and only if the id in the file is not yours.

Check that **Connected to** includes Jira on your intended site. If it shows only Confluence, run `forge install --site YOUR-SITE.atlassian.net --product Jira --environment development` with your site's hostname. Open a Jira project to find **LabelDelta**. The local FastAPI server is optional.

For existing installations run `forge install --upgrade` after deploying. The graph query requires `read:graph:issue:jira`. Check Connected Apps in Atlassian Administration if the graph returns no items.

## Try it

1. Open a Jira project, then the **LabelDelta** tab. Choose **Load demo catalog**.
2. Open a work item. Under **Apps**, choose **License check**.
3. Pick **Midnight Harbour**, **Poland**, **radio**, and a date in 2026. Save. The panel shows **Covered** by Aurora Media.
4. Change the channel to **tv** and save. The panel shows **Not covered** and that the channel is not included.
5. Back on the **LabelDelta** tab, open **Placements**. The work item is listed as not covered.
6. In JQL search, run `placementChannel = "tv"`.
7. In Rovo chat, pick **LabelDelta Rights Advisor** and ask "Which placements in this project are not covered?"

### Review a release across Jira, Rovo and MCP

1. Link a second work item to the first using a Jira dependency. Give it the same music, country and date with the radio channel. Leave the first on TV.
2. Open **Check linked work with Teamwork Graph** in the first panel after indexing. The linked radio placement should be covered. The original TV placement remains uncovered. Radio and VOD are alternatives for Poland on that date.
3. Ask Rights Advisor to review the release and linked items for the actual Jira key. Compare the returned verdicts with the panels.
4. In Rovo Studio, add LabelDelta tools to a custom agent. Call `review-release` with `{"issueKey":"MEDIA-12"}` using a real key. Verify a proposed change with `check-placement`. The remaining tools are `check-work-item`, `list-placements` and `list-catalog`. External MCP clients require separate administrator enablement in Connected Apps.

The [curated query](https://developer.atlassian.com/platform/teamwork-graph/curated-queries/) reads the first eight related IDs as the caller. Jira checks access to each item again. Each item uses its own project's catalog. Results describe visible data only. A partial page, failed read or graph outage cannot establish release readiness. Graph checks run on demand and never control workflow transitions.

See the [Marketplace draft and review checklist](MARKETPLACE.md).

### Workflow validators

In the workflow editor, add a rule to a transition (for example the one into **Approved**), choose **Validate details**, and pick one:

- **Placement is licensed** blocks unless the work item has a placement and a grant covers it.
- **Placement is licensed, when one is set** blocks only a placement that no grant covers. Work items without a placement pass.

If LabelDelta cannot read the work item or the catalog, both validators block the transition.

## Tests

```powershell
npm test
```

The tests run on Node's built-in runner with in-memory stand-ins for Forge storage and the Jira API. They cover the compliance rules, input validation, the catalog, the workflow validators, and the Rovo actions. The resolvers and the UI are not covered and need a deployed app to exercise.

## Where the data lives

- **Catalog.** Forge Key-Value Store, one record per asset with its grants, under `catalog#<projectId>#asset#<assetId>`. Each project has its own catalog.
- **Placement.** The issue property `labeldelta.placement` on the work item: `assetId`, `country`, `channel`, `broadcastDate`. It is written as the user, so Jira's edit permission applies.

## Layout

```text
manifest.yml               modules, scopes, Rovo agent prompt
src/index.js               exports every function handler
src/domain/                validation and the compliance rules, no Forge imports
src/storage/               rights catalog on Forge KVS
src/jira/issues.js         Jira REST calls
src/services.js            checks for one work item and for a project
src/resolvers.js           backend of the two UI surfaces
src/validators.js          workflow validators
src/actions.js             Rovo actions
src/frontend/              UI Kit, one resource for both surfaces
test/                      tests and fakes
```

## Limits

- Anyone who can open the project tab can edit the catalog.
- The Placements tab and the `list-placements` action read the first 100 placements by broadcast date and say when there are more.
- Two people saving grants on the same asset at the same moment: the later save wins.
- A new asset can take a few seconds to appear in lists after it is added in another browser tab.
