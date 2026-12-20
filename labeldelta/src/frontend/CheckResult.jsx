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

/** Verdict with the grants that cover the placement, or why each one misses. */
export const CheckResult = ({ check, reasonText }) => {
    const covered = isCovered(check);
    return (
        <SectionMessage
            appearance={covered ? "success" : "error"}
            title={covered ? "Covered" : "Not covered"}
        >
            <Stack space="space.100">
                <Text>{check.summary}</Text>
                {!!check.alternativeChannels?.length && (
                    <Text>
                        Covered channels for the same country and date: {check.alternativeChannels.join(", ")}.
                    </Text>
                )}
                {covered ? (
                    <List type="unordered">
                        {check.matches.map((grant) => (
                            <ListItem key={grant.id}>
                                {grant.licensee}: {grantLine(grant)}
                            </ListItem>
                        ))}
                    </List>
                ) : (
                    check.gaps.length > 0 && (
                        <List type="unordered">
                            {check.gaps.map((gap) => (
                                <ListItem key={gap.grantId}>
                                    {gap.licensee}: {gapText(gap, reasonText)}
                                </ListItem>
                            ))}
                        </List>
                    )
                )}
            </Stack>
        </SectionMessage>
    );
};
