// Same sample data as the web prototype's seed (web/app/store.py).
export const DEMO_CATALOG = [
  {
    title: "Midnight Harbour",
    assetType: "music",
    rightsHolder: "Northline",
    grants: [
      {
        licensee: "Aurora Media",
        territories: ["PL", "DE", "CZ"],
        channels: ["radio", "vod"],
        startsOn: "2026-01-01",
        endsOn: "2026-12-31",
      },
      {
        licensee: "Northline Direct",
        territories: ["US"],
        channels: ["social"],
        startsOn: "2026-06-01",
        endsOn: "2026-08-31",
      },
    ],
  },
  {
    title: "City Lights Cutdown",
    assetType: "video",
    rightsHolder: "Frame & Co",
    grants: [
      {
        licensee: "Frame & Co Distribution",
        territories: ["WORLD"],
        channels: ["tv", "vod"],
        startsOn: "2025-01-01",
        endsOn: "2027-06-30",
      },
    ],
  },
  {
    title: "Archive Portrait 1974",
    assetType: "still",
    rightsHolder: "Kolekcja Estate",
    grants: [
      {
        licensee: "Galerie Sud",
        territories: ["FR", "IT"],
        channels: ["theatrical"],
        startsOn: "2024-01-01",
        endsOn: "2025-12-31",
      },
    ],
  },
];
