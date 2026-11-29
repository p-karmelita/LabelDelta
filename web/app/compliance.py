from app.models import AssetOut, CheckOut, GapOut, GrantOut, PlacementIn

REASON_TEXT = {
    "territory": "Territory is outside this grant.",
    "channel": "Channel is not included.",
    "before_window": "Broadcast date is before the grant starts.",
    "after_window": "Broadcast date is after the grant ends.",
}


def gap_reasons(grant: GrantOut, placement: PlacementIn) -> list[str]:
    reasons: list[str] = []
    if "WORLD" not in grant.territories and placement.country not in grant.territories:
        reasons.append("territory")
    if placement.channel not in grant.channels:
        reasons.append("channel")
    if placement.broadcast_date < grant.starts_on:
        reasons.append("before_window")
    elif placement.broadcast_date > grant.ends_on:
        reasons.append("after_window")
    return reasons


def evaluate(asset: AssetOut, grants: list[GrantOut], placement: PlacementIn) -> CheckOut:
    matches: list[GrantOut] = []
    gaps: list[GapOut] = []
    for grant in grants:
        reasons = gap_reasons(grant, placement)
        if reasons:
            gaps.append(GapOut(grant_id=grant.id, licensee=grant.licensee, reasons=reasons))
        else:
            matches.append(grant)

    if matches:
        names = ", ".join(grant.licensee for grant in matches)
        summary = f"Covered by {names}."
        verdict = "covered"
    elif not grants:
        summary = "No grant is on file for this asset."
        verdict = "not_covered"
    else:
        summary = "Not covered. Every grant on file misses this placement."
        verdict = "not_covered"

    return CheckOut(
        verdict=verdict,
        summary=summary,
        asset=asset,
        placement=placement,
        matches=matches,
        gaps=gaps,
    )
