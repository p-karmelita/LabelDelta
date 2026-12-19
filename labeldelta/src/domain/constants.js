export const ASSET_TYPES = ["music", "video", "still"];

export const CHANNELS = ["tv", "radio", "vod", "social", "theatrical"];

export const WORLD = "WORLD";

// Offered in the pickers. Grants accept any two-letter code, not only these.
export const COUNTRIES = [
  { code: "AT", name: "Austria" },
  { code: "AU", name: "Australia" },
  { code: "BE", name: "Belgium" },
  { code: "CA", name: "Canada" },
  { code: "CH", name: "Switzerland" },
  { code: "CZ", name: "Czechia" },
  { code: "DE", name: "Germany" },
  { code: "DK", name: "Denmark" },
  { code: "ES", name: "Spain" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "GB", name: "United Kingdom" },
  { code: "HU", name: "Hungary" },
  { code: "IE", name: "Ireland" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "LT", name: "Lithuania" },
  { code: "NL", name: "Netherlands" },
  { code: "NO", name: "Norway" },
  { code: "PL", name: "Poland" },
  { code: "PT", name: "Portugal" },
  { code: "RO", name: "Romania" },
  { code: "SE", name: "Sweden" },
  { code: "SK", name: "Slovakia" },
  { code: "UA", name: "Ukraine" },
  { code: "US", name: "United States" },
];

export const REASON_TEXT = {
  territory: "Territory is outside this grant.",
  channel: "Channel is not included.",
  before_window: "Broadcast date is before the grant starts.",
  after_window: "Broadcast date is after the grant ends.",
};

export const MAX_GRANTS_PER_ASSET = 100;

export const PLACEMENT_PROPERTY = "labeldelta.placement";

export const META = {
  assetTypes: ASSET_TYPES,
  channels: CHANNELS,
  countries: COUNTRIES,
  world: WORLD,
  reasonText: REASON_TEXT,
};
