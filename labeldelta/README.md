# LabelDelta

Jira Forge app that compares a planned media placement with the license that covers it.

This directory is Stage 0: a project page and an issue panel that both call one resolver. Catalog, grants, and the compliance check are not built yet.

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
forge install --demo-site
forge tunnel
```

`forge register` replaces the placeholder app id in `manifest.yml`. Run it once.

`read:jira-work` and `write:jira-work` are declared now so the first install already includes the consent later stages need.

## Where to look in Jira

- Project tab **LabelDelta**: rights catalog surface.
- Work item, **Apps** menu, **License check**: placement surface. The menu item is available to users who can edit the work item.

The development environment adds `(development)` to those titles.

## Layout

```text
manifest.yml
src/index.js              resolver
src/frontend/index.jsx    both Jira surfaces
```
