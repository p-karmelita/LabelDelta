# LabelDelta

Project for Codegeist 2026. Compares a planned media placement with the license that covers it.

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

Set the import path before starting the server.

```powershell
$env:LABELDELTA_ASSET_IMPORT = 'C:\data\assets.json'
.\.venv\Scripts\python -m uvicorn app.main:app --app-dir web
```

The server validates the entire file at startup and stops with an error if it cannot load it. The imported catalog starts with new IDs and no grants. Edits live in memory, and a restart reloads the JSON file. Remove the variable with `Remove-Item Env:LABELDELTA_ASSET_IMPORT` to start with the demo catalog again.

## Jira Forge app

The Forge app in `labeldelta/` is the same check inside Jira: a rights catalog per project, a placement on each work item, workflow validators, JQL fields, and a Rovo agent. It keeps its own data in Forge storage and does not call the web prototype. See `labeldelta/README.md`.

