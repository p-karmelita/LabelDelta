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

The Jira Forge app lives in `labeldelta/`. See `labeldelta/README.md`.

