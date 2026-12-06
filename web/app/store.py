import threading
from datetime import date

from app.models import AssetIn, AssetOut, AssetType, Channel, GrantIn, GrantOut


class NotFoundError(LookupError):
    def __init__(self, kind: str, item_id: int) -> None:
        super().__init__(f"{kind} {item_id} was not found.")
        self.kind = kind
        self.item_id = item_id


class Store:
    """Process-local catalog. Restarting the server restores the seed data."""

    def __init__(self, seed: bool = True) -> None:
        self._lock = threading.Lock()
        self._assets: dict[int, AssetOut] = {}
        self._grants: dict[int, GrantOut] = {}
        self._next_asset = 1
        self._next_grant = 1
        if seed:
            self._seed()

    def _seed(self) -> None:
        harbour = self.create_asset(
            AssetIn(title="Midnight Harbour", asset_type=AssetType.music, rights_holder="Northline")
        )
        lights = self.create_asset(
            AssetIn(title="City Lights Cutdown", asset_type=AssetType.video, rights_holder="Frame & Co")
        )
        portrait = self.create_asset(
            AssetIn(
                title="Archive Portrait 1974",
                asset_type=AssetType.still,
                rights_holder="Kolekcja Estate",
            )
        )
        self.create_grant(
            GrantIn(
                asset_id=harbour.id,
                licensee="Aurora Media",
                territories=["PL", "DE", "CZ"],
                channels=[Channel.radio, Channel.vod],
                starts_on=date(2026, 1, 1),
                ends_on=date(2026, 12, 31),
            )
        )
        self.create_grant(
            GrantIn(
                asset_id=harbour.id,
                licensee="Northline Direct",
                territories=["US"],
                channels=[Channel.social],
                starts_on=date(2026, 6, 1),
                ends_on=date(2026, 8, 31),
            )
        )
        self.create_grant(
            GrantIn(
                asset_id=lights.id,
                licensee="Frame & Co Distribution",
                territories=["WORLD"],
                channels=[Channel.tv, Channel.vod],
                starts_on=date(2025, 1, 1),
                ends_on=date(2027, 6, 30),
            )
        )
        self.create_grant(
            GrantIn(
                asset_id=portrait.id,
                licensee="Galerie Sud",
                territories=["FR", "IT"],
                channels=[Channel.theatrical],
                starts_on=date(2024, 1, 1),
                ends_on=date(2025, 12, 31),
            )
        )

    def create_asset(self, payload: AssetIn) -> AssetOut:
        with self._lock:
            asset = AssetOut(id=self._next_asset, **payload.model_dump())
            self._next_asset += 1
            self._assets[asset.id] = asset
            return asset

    def update_asset(self, asset_id: int, payload: AssetIn) -> AssetOut:
        with self._lock:
            if asset_id not in self._assets:
                raise NotFoundError("Asset", asset_id)
            asset = AssetOut(id=asset_id, **payload.model_dump())
            self._assets[asset_id] = asset
            return asset

    def list_assets(self) -> list[AssetOut]:
        with self._lock:
            return list(self._assets.values())

    def get_asset(self, asset_id: int) -> AssetOut:
        with self._lock:
            asset = self._assets.get(asset_id)
        if asset is None:
            raise NotFoundError("Asset", asset_id)
        return asset

    def delete_asset(self, asset_id: int) -> None:
        with self._lock:
            if asset_id not in self._assets:
                raise NotFoundError("Asset", asset_id)
            del self._assets[asset_id]
            doomed = [grant_id for grant_id, grant in self._grants.items() if grant.asset_id == asset_id]
            for grant_id in doomed:
                del self._grants[grant_id]

    def create_grant(self, payload: GrantIn) -> GrantOut:
        with self._lock:
            if payload.asset_id not in self._assets:
                raise NotFoundError("Asset", payload.asset_id)
            grant = GrantOut(id=self._next_grant, **payload.model_dump())
            self._next_grant += 1
            self._grants[grant.id] = grant
            return grant

    def list_grants(self, asset_id: int | None = None) -> list[GrantOut]:
        with self._lock:
            grants = list(self._grants.values())
        if asset_id is None:
            return grants
        return [grant for grant in grants if grant.asset_id == asset_id]

    def delete_grant(self, grant_id: int) -> None:
        with self._lock:
            if grant_id not in self._grants:
                raise NotFoundError("Grant", grant_id)
            del self._grants[grant_id]

    def catalog(self) -> list[dict]:
        with self._lock:
            assets = list(self._assets.values())
            grants = list(self._grants.values())
        grouped: dict[int, list[GrantOut]] = {asset.id: [] for asset in assets}
        for grant in grants:
            grouped.setdefault(grant.asset_id, []).append(grant)
        return [
            {**asset.model_dump(), "grants": [grant.model_dump() for grant in grouped.get(asset.id, [])]}
            for asset in assets
        ]
