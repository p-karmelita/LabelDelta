# LabelDelta

[![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.119%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![@forge](https://img.shields.io/badge/AtForge-Forge-6A5ACD?style=for-the-badge&logo=atlassian&logoColor=white)](https://developer.atlassian.com/platform/forge/)
[![npm](https://img.shields.io/badge/npm-Node--package-orange?style=for-the-badge&logo=npm&logoColor=white)](https://www.npmjs.com/)
[![pytest](https://img.shields.io/badge/tests-pytest-0A6EBF?style=for-the-badge&logo=pytest&logoColor=white)](https://docs.pytest.org/)
[![Ruff](https://img.shields.io/badge/lint-Ruff-111827?style=for-the-badge&logo=ruff&logoColor=white)](https://beta.ruff.rs/)

LabelDelta helps teams check media rights before release. Built for Codegeist 2026, the Jira app compares a planned placement with the grants on file and explains any mismatch in territory, channel or date.

[Set up the Forge app](labeldelta/README.md#first-run) · [Try the Jira demo](labeldelta/README.md#try-it) · [Review a release with Rovo and MCP](labeldelta/README.md#review-a-release-across-jira-rovo-and-mcp)

## Live Demo

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen?style=for-the-badge)](https://label-delta.replit.app/)

## Web prototype

FastAPI app in `web/`. It keeps an in-memory rights catalog and checks a placement (country, channel, broadcast date) against the grants on file. Data resets when the server stops.

From the repository root:

```powershell
.\.venv\Scripts\python -m pip install -r web\requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --app-dir web --reload
```

Open http://127.0.0.1:8000 . Interactive API docs are at http://127.0.0.1:8000/docs .

Use **Edit** on a catalog entry to change its title, type, or rights holder. Saving keeps the asset ID and its existing grants.

### Import an asset catalog at startup

Save a UTF-8 JSON file containing an array of assets. Each entry uses the same fields as the add form. The supported types are `music`, `video`, and `still`.

```json
[
  {
    "title": "Evening Cut",
    "asset_type": "video",
    "rights_holder": "Frame & Co"
  }
]
```

Run this optional step only after saving the file. Replace the example path with the path to your own JSON file.

```powershell
$env:LABELDELTA_ASSET_IMPORT = (Resolve-Path -LiteralPath '.\assets.json' -ErrorAction Stop).Path
.\.venv\Scripts\python -m uvicorn app.main:app --app-dir web
```

The server validates the entire file at startup and stops with an error if it cannot load it. The imported catalog starts with new IDs and no grants. Edits live in memory, and a restart reloads the JSON file. Remove the variable with `Remove-Item Env:LABELDELTA_ASSET_IMPORT` to start with the demo catalog again.

## Jira Forge app

The Forge app in `labeldelta/` is the same check inside Jira: a rights catalog per project, a placement on each work item, workflow validators, JQL fields, and a Rovo agent. It keeps its own data in Forge storage and does not call the web prototype. See `labeldelta/README.md`.

