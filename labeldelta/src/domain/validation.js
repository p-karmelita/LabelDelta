import { ASSET_TYPES, CHANNELS, WORLD } from "./constants.js";
import { ValidationError } from "./errors.js";

const TERRITORY = /^[A-Z]{2}$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ID = /^[A-Za-z0-9-]{1,64}$/;
const MAX_TEXT = 160;

function text(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new ValidationError(`${label} cannot be blank.`);
  }
  const cleaned = value.trim();
  if (cleaned.length > MAX_TEXT) {
    throw new ValidationError(`${label} must be ${MAX_TEXT} characters or fewer.`);
  }
  return cleaned;
}

function oneOf(value, allowed, label) {
  const token = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!allowed.includes(token)) {
    throw new ValidationError(`${label} must be one of: ${allowed.join(", ")}.`);
  }
  return token;
}

export function parseDate(value, label) {
  const match = typeof value === "string" ? ISO_DATE.exec(value.trim()) : null;
  if (match) {
    const [year, month, day] = match.slice(1).map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    // Date.UTC rolls 2026-02-31 over to March, so compare the parts back.
    if (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    ) {
      return match[0];
    }
  }
  throw new ValidationError(`${label} must be a date written as YYYY-MM-DD.`);
}

export function parseId(value, label) {
  if (typeof value !== "string" || !ID.test(value)) {
    throw new ValidationError(`${label} is not a valid ID.`);
  }
  return value;
}

export function parseCountry(value) {
  const token = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!TERRITORY.test(token)) {
    throw new ValidationError("Country must be a two-letter code.");
  }
  return token;
}

export function normalizeTerritories(values) {
  // Rovo and CSV-style input arrive as one comma-separated string.
  const list = typeof values === "string" ? values.split(",") : values;
  if (!Array.isArray(list)) {
    throw new ValidationError("At least one territory is required.");
  }
  const cleaned = [];
  for (const raw of list) {
    const token = typeof raw === "string" ? raw.trim().toUpperCase() : "";
    if (token !== WORLD && !TERRITORY.test(token)) {
      throw new ValidationError(
        `Territory must be ${WORLD} or a two-letter code, got "${raw}".`,
      );
    }
    if (!cleaned.includes(token)) {
      cleaned.push(token);
    }
  }
  if (!cleaned.length) {
    throw new ValidationError("At least one territory is required.");
  }
  return cleaned;
}

function parseChannels(values) {
  const list = typeof values === "string" ? values.split(",") : values;
  if (!Array.isArray(list) || !list.length) {
    throw new ValidationError("At least one channel is required.");
  }
  const unique = [];
  for (const raw of list) {
    const channel = oneOf(raw, CHANNELS, "Channel");
    if (!unique.includes(channel)) {
      unique.push(channel);
    }
  }
  return unique;
}

export function parseAsset(input) {
  return {
    title: text(input?.title, "Title"),
    assetType: oneOf(input?.assetType, ASSET_TYPES, "Asset type"),
    rightsHolder: text(input?.rightsHolder, "Rights holder"),
  };
}

export function parseGrant(input) {
  const grant = {
    licensee: text(input?.licensee, "Licensee"),
    territories: normalizeTerritories(input?.territories),
    channels: parseChannels(input?.channels),
    startsOn: parseDate(input?.startsOn, "Start date"),
    endsOn: parseDate(input?.endsOn, "End date"),
  };
  if (grant.endsOn < grant.startsOn) {
    throw new ValidationError("End date is before the start date.");
  }
  return grant;
}

export function parsePlacement(input) {
  return {
    assetId: parseId(input?.assetId, "Asset"),
    country: parseCountry(input?.country),
    channel: oneOf(input?.channel, CHANNELS, "Channel"),
    broadcastDate: parseDate(input?.broadcastDate, "Broadcast date"),
  };
}
