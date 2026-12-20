import React from "react";
import { List, ListItem, Lozenge, SectionMessage, Stack, Text } from "@forge/react";

export const isCovered = (check) => check.verdict === "covered";

export const VerdictLozenge = ({ check }) =>
    isCovered(check) ? (
        <Lozenge appearance="success" isBold>
            Covered
        </Lozenge>
    ) : (
        <Lozenge appearance="removed" isBold>
            Not covered
        </Lozenge>
    );

export const grantLine = (grant) =>
    `${grant.territories.join(", ")} · ${grant.channels.join(", ")} · ${grant.startsOn} to ${grant.endsOn}`;

export const gapText = (gap, reasonText) =>
    gap.reasons.map((reason) => reasonText[reason] || reason).join(" ");
