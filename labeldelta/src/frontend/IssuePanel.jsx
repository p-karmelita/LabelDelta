import React, { useEffect, useState } from "react";
import {
  Button,
  ButtonGroup,
  DatePicker,
  Inline,
  Label,
  LoadingButton,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
} from "@forge/react";

import { call, channelOptions, countryOptions, pick } from "./api.js";
import { CheckResult } from "./CheckResult.jsx";

const EMPTY = { assetId: "", country: "", channel: "", broadcastDate: "" };

const IssuePanel = () => {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    call("getIssueCheck")
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setForm(result.placement || EMPTY);
          setEditing(!result.placement);
        }
      })
      .catch((failure) => {
        if (!cancelled) {
          setLoadError(failure.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loadError) {
    return (
      <SectionMessage appearance="error" title="License check did not load">
        <Text>{loadError}</Text>
      </SectionMessage>
    );
  }
  if (!data) {
    return <Spinner label="Loading the license check" />;
  }

  const { meta, assets, placement, check } = data;

  const savedAsset = placement && assets.find((asset) => asset.id === placement.assetId);

  return (
    <Stack space="space.200">
      {check && <CheckResult check={check} reasonText={meta.reasonText} />}

      {placement && !editing && (
        <Stack space="space.100">
          <Text>
            {savedAsset ? savedAsset.title : "Removed asset"} · {placement.channel} in{" "}
            {placement.country} on {placement.broadcastDate}
          </Text>
        </Stack>
      )}
    </Stack>
  );
};

export default IssuePanel;
