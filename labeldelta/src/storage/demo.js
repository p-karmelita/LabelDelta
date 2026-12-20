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
];
