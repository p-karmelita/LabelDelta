import re
from datetime import date
from enum import Enum

from pydantic import BaseModel, Field, field_validator, model_validator

_TERRITORY = re.compile(r"[A-Z]{2}")


class AssetType(str, Enum):
    music = "music"
    video = "video"
    still = "still"


class Channel(str, Enum):
    tv = "tv"
    radio = "radio"
    vod = "vod"
    social = "social"
    theatrical = "theatrical"


def normalize_territories(values: list[str]) -> list[str]:
    cleaned: list[str] = []
    for raw in values:
        token = raw.strip().upper()
        if token != "WORLD" and not _TERRITORY.fullmatch(token):
            raise ValueError(f"Territory must be WORLD or a two-letter code, got {raw!r}.")
        if token not in cleaned:
            cleaned.append(token)
    if not cleaned:
        raise ValueError("At least one territory is required.")
    return cleaned


class AssetIn(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    asset_type: AssetType
    rights_holder: str = Field(min_length=1, max_length=160)

    @field_validator("title", "rights_holder")
    @classmethod
    def strip_text(cls, value: str) -> str:
        text = value.strip()
        if not text:
            raise ValueError("This field cannot be blank.")
        return text


class AssetOut(AssetIn):
    title: str
    id: int



class GrantIn(BaseModel):
    asset_id: int
    licensee: str = Field(min_length=1, max_length=160)
    territories: list[str] = Field(min_length=1)
    channels: list[Channel] = Field(min_length=1)
    starts_on: date
    ends_on: date

    @field_validator("licensee")
    @classmethod
    def strip_licensee(cls, value: str) -> str:
        text = value.strip()
        if not text:
            raise ValueError("Licensee cannot be blank.")
        return text

    @field_validator("territories")
    @classmethod
    def clean_territories(cls, values: list[str]) -> list[str]:
        return normalize_territories(values)

    @field_validator("channels")
    @classmethod
    def unique_channels(cls, values: list[Channel]) -> list[Channel]:
        unique: list[Channel] = []
        for channel in values:
            if channel not in unique:
                unique.append(channel)
        return unique

    @model_validator(mode="after")
    def window_order(self) -> "GrantIn":
        if self.ends_on < self.starts_on:
            raise ValueError("ends_on is before starts_on.")
        return self


class GrantOut(GrantIn):
    id: int


class CatalogAsset(AssetOut):
    grants: list[GrantOut]


class PlacementIn(BaseModel):
    asset_id: int
    country: str
    channel: Channel
    broadcast_date: date

    @field_validator("country")
    @classmethod
    def country_code(cls, value: str) -> str:
        token = value.strip().upper()
        if not _TERRITORY.fullmatch(token):
            raise ValueError("Country must be a two-letter code.")
        return token


class GapOut(BaseModel):
    grant_id: int
    licensee: str
    reasons: list[str]


class CheckOut(BaseModel):
    verdict: str
    summary: str
    asset: AssetOut
    placement: PlacementIn
    matches: list[GrantOut]
    gaps: list[GapOut]
