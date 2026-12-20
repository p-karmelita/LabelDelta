import React, { useEffect, useState } from "react";
import {
  Button,
  DynamicTable,
  Inline,
  Link,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from "@forge/react";

import { call } from "./api.js";
import { gapText, isCovered, VerdictLozenge } from "./CheckResult.jsx";

const HEAD = {
  cells: [
    { key: "key", content: "Work item" },
    { key: "asset", content: "Asset" },
    { key: "placement", content: "Placement" },
    { key: "date", content: "Broadcast date", isSortable: true },
    { key: "verdict", content: "License", isSortable: true },
    { key: "detail", content: "Detail" },
  ],
};

const detail = (check, reasonText) => {
  if (isCovered(check)) {
    return check.matches.map((grant) => grant.licensee).join(", ");
  }
  if (!check.gaps.length) {
    return check.summary;
  }
  return check.gaps.map((gap) => `${gap.licensee}: ${gapText(gap, reasonText)}`).join(" ");
};

/** Every work item in the project that has a placement, checked live. */
const PlacementsTab = ({ meta }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setError(null);
    return call("listPlacements")
      .then(setData)
      .catch((failure) => setError(failure.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (!data && loading) {
    return <Spinner label="Checking placements" />;
  }

  const rows = (data?.rows || []).map(({ key, summary, status, check }) => ({
    key,
    cells: [
      {
        key: "key",
        content: (
          <Stack space="space.0">
            <Link href={`/browse/${key}`} openNewTab>
              {key}
            </Link>
            <Text size="small">
              {summary} · {status}
            </Text>
          </Stack>
        ),
      },
      { key: "asset", content: check.asset?.title || "Not in catalog" },
      {
        key: "placement",
        content: check.placement
          ? `${check.placement.channel} in ${check.placement.country}`
          : "Not valid",
      },
      { key: check.placement?.broadcastDate || "", content: check.placement?.broadcastDate || "" },
      { key: check.verdict, content: <VerdictLozenge check={check} /> },
      { key: "detail", content: detail(check, meta.reasonText) },
    ],
  }));
  const uncovered = (data?.rows || []).filter((row) => !isCovered(row.check)).length;

  return (
    <Stack space="space.200">
      {error && (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      )}
      {data && (
        <>
          <Inline spread="space-between" alignBlock="center">
            <Text>
              {rows.length
                ? `${uncovered} of ${rows.length} placements not covered`
                : "Placements are added on work items, under Apps, License check."}
            </Text>
            <Button isDisabled={loading} onClick={load}>
              Refresh
            </Button>
          </Inline>
          {data.truncated && (
            <SectionMessage appearance="warning">
              <Text>
                Showing the first {rows.length} placements by broadcast date. This project has
                more.
              </Text>
            </SectionMessage>
          )}
          <DynamicTable
            head={HEAD}
            rows={rows}
            rowsPerPage={25}
            isLoading={loading}
            emptyView={<Text>No work item in this project has a placement yet.</Text>}
          />
        </>
      )}
    </Stack>
  );
};

export default PlacementsTab;
