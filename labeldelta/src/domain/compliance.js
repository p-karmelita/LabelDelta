import { CHANNELS, WORLD } from "./constants.js";

// Dates are validated YYYY-MM-DD strings, so string comparison orders them.
export function gapReasons(grant, placement) {
  const reasons = [];
  if (
    !grant.territories.includes(WORLD) &&
    !grant.territories.includes(placement.country)
  ) {
    reasons.push("territory");
  }
  if (!grant.channels.includes(placement.channel)) {
    reasons.push("channel");
  }
  if (placement.broadcastDate < grant.startsOn) {
    reasons.push("before_window");
  } else if (placement.broadcastDate > grant.endsOn) {
    reasons.push("after_window");
  }
  return reasons;
}

export function evaluate(asset, placement) {
  const grants = asset.grants || [];
  const matches = [];
  const gaps = [];
  for (const grant of grants) {
    const reasons = gapReasons(grant, placement);
    if (reasons.length) {
      gaps.push({ grantId: grant.id, licensee: grant.licensee, reasons });
    } else {
      matches.push(grant);
    }
  }

  let summary;
  if (matches.length) {
    summary = `Covered by ${matches.map((grant) => grant.licensee).join(", ")}.`;
  } else if (!grants.length) {
    summary = "No grant is on file for this asset.";
  } else {
    summary = "Not covered. Every grant on file misses this placement.";
  }

  return {
    verdict: matches.length ? "covered" : "not_covered",
    alternativeChannels: matches.length ? [] : CHANNELS.filter((channel) =>
      grants.some((grant) => !gapReasons(grant, { ...placement, channel }).length),
    ),
    summary,
    asset: {
      id: asset.id,
      title: asset.title,
      assetType: asset.assetType,
      rightsHolder: asset.rightsHolder,
    },
    placement,
    matches,
    gaps,
  };
}

// A placement that cannot be evaluated is never reported as covered.
export function unresolved(placement, summary) {
  return {
    verdict: "not_covered",
    summary,
    asset: null,
    placement,
    matches: [],
    gaps: [],
  };
}
