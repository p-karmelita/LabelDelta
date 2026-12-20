import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import TypeAdapter, ValidationError

from app.compliance import REASON_TEXT, evaluate
from app.models import (
    AssetIn,
    AssetOut,
    CatalogAsset,
    Channel,
    CheckOut,
    GrantIn,
    GrantOut,
    PlacementIn,
)
from app.store import NotFoundError, Store

STATIC_DIR = Path(__file__).resolve().parent / "static"

TERRITORIES = ["PL", "DE", "CZ", "FR", "IT", "ES", "GB", "US", "WORLD"]


def load_asset_catalog(path: Path) -> Store:
    try:
        assets = TypeAdapter(list[AssetIn]).validate_json(path.read_bytes())
    except FileNotFoundError as error:
        raise ValueError(
            f"Asset catalog not found at {path}. Set LABELDELTA_ASSET_IMPORT "
            "to an existing JSON file or unset it to use the demo catalog."
        ) from error
    except (OSError, ValidationError) as error:
        raise ValueError(f"Could not import the asset catalog from {path}.") from error

    store = Store(seed=False)
    for asset in assets:
        store.create_asset(asset)
    return store


def create_app(store: Store | None = None) -> FastAPI:
    app = FastAPI(
        title="LabelDelta",
        version="0.1.0",
        summary="Prototype that compares a planned placement with the license that covers it.",
    )
    app.state.store = store or Store()

    @app.get("/api/health")
    def health() -> dict:
        return {"ok": True, "stage": "prototype"}

    @app.get("/api/meta")
    def meta() -> dict:
        return {
            "asset_types": ["music", "video", "still"],
            "channels": [channel.value for channel in Channel],
            "territories": TERRITORIES,
            "reason_text": REASON_TEXT,
        }

    @app.get("/api/assets", response_model=list[AssetOut])
    def list_assets(request: Request) -> list[AssetOut]:
        return request.app.state.store.list_assets()

    @app.post("/api/assets", response_model=AssetOut, status_code=201)
    def create_asset(payload: AssetIn, request: Request) -> AssetOut:
        return request.app.state.store.create_asset(payload)

    @app.get("/api/assets/{asset_id}", response_model=AssetOut)
    def get_asset(asset_id: int, request: Request) -> AssetOut:
        return _call(request.app.state.store.get_asset, asset_id)

    @app.put("/api/assets/{asset_id}", response_model=AssetOut)
    def update_asset(asset_id: int, payload: AssetIn, request: Request) -> AssetOut:
        return _call(request.app.state.store.update_asset, asset_id, payload)

    @app.delete("/api/assets/{asset_id}", status_code=204)
    def delete_asset(asset_id: int, request: Request) -> None:
        _call(request.app.state.store.delete_asset, asset_id)

    @app.get("/api/grants", response_model=list[GrantOut])
    def list_grants(
        request: Request,
        asset_id: int | None = Query(default=None),
    ) -> list[GrantOut]:
        return request.app.state.store.list_grants(asset_id)

    @app.post("/api/grants", response_model=GrantOut, status_code=201)
    def create_grant(payload: GrantIn, request: Request) -> GrantOut:
        return _call(request.app.state.store.create_grant, payload)

    @app.delete("/api/grants/{grant_id}", status_code=204)
    def delete_grant(grant_id: int, request: Request) -> None:
        _call(request.app.state.store.delete_grant, grant_id)

    @app.get("/api/catalog", response_model=list[CatalogAsset])
    def catalog(request: Request) -> list[dict]:
        return request.app.state.store.catalog()

    @app.post("/api/checks", response_model=CheckOut)
    def check_placement(payload: PlacementIn, request: Request) -> CheckOut:
        store: Store = request.app.state.store
        asset = _call(store.get_asset, payload.asset_id)
        grants = store.list_grants(payload.asset_id)
        return evaluate(asset, grants, payload)

    @app.get("/")
    def index() -> FileResponse:
        return FileResponse(STATIC_DIR / "index.html")

    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
    return app


def _call(func, *args):
    try:
        return func(*args)
    except NotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


asset_import_path = os.getenv("LABELDELTA_ASSET_IMPORT")
app = create_app(load_asset_catalog(Path(asset_import_path)) if asset_import_path else None)
