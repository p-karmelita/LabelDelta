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
import ReleaseReview from "./ReleaseReview.jsx";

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
  const assetChoices = assets.map((asset) => ({
    label: `${asset.title} (${asset.assetType})`,
    value: asset.id,
  }));
  const countries = countryOptions(meta, [form.country]);
  const channels = channelOptions(meta);
  const complete = form.assetId && form.country && form.channel && form.broadcastDate;
  const set = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));

  const run = async (name, payload, action) => {
    setBusy(action);
    setError(null);
    try {
      const result = await call(name, payload);
      setData((current) => ({ ...current, ...result }));
      setForm(result.placement || EMPTY);
      setEditing(!result.placement);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(null);
    }
  };

  const cancel = () => {
    setForm(placement || EMPTY);
    setEditing(false);
    setError(null);
  };

  const savedAsset = placement && assets.find((asset) => asset.id === placement.assetId);

  return (
    <Stack space="space.200">
      {check && <CheckResult check={check} reasonText={meta.reasonText} />}
      {!busy && <ReleaseReview />}

      {placement && !editing && (
        <Stack space="space.100">
          <Text>
            {savedAsset ? savedAsset.title : "Removed asset"} · {placement.channel} in{" "}
            {placement.country} on {placement.broadcastDate}
          </Text>
          <ButtonGroup label="Placement actions">
            <Button onClick={() => setEditing(true)}>Edit placement</Button>
            <LoadingButton
              appearance="subtle"
              isLoading={busy === "clear"}
              onClick={() => run("clearPlacement", undefined, "clear")}
            >
              Remove placement
            </LoadingButton>
          </ButtonGroup>
        </Stack>
      )}

      {editing && !assets.length && (
        <SectionMessage appearance="information" title="The rights catalog is empty">
          <Text>
            Add licensed assets and their grants on the LabelDelta page of this project, then
            come back to check a placement.
          </Text>
        </SectionMessage>
      )}

      {editing && assets.length > 0 && (
        <Stack space="space.150">
          {!placement && !check && (
            <Text>Say where and when this work item will use a licensed asset.</Text>
          )}
          <Stack space="space.050">
            <Label labelFor="placement-asset">Asset</Label>
            <Select
              inputId="placement-asset"
              options={assetChoices}
              value={pick(assetChoices, form.assetId)}
              onChange={(option) => set("assetId")(option?.value || "")}
              placeholder="Choose an asset"
            />
          </Stack>
          <Inline space="space.150" shouldWrap>
            <Stack space="space.050" grow="fill">
              <Label labelFor="placement-country">Country</Label>
              <Select
                inputId="placement-country"
                options={countries}
                value={pick(countries, form.country)}
                onChange={(option) => set("country")(option?.value || "")}
                placeholder="Choose a country"
              />
            </Stack>
            <Stack space="space.050" grow="fill">
              <Label labelFor="placement-channel">Channel</Label>
              <Select
                inputId="placement-channel"
                options={channels}
                value={pick(channels, form.channel)}
                onChange={(option) => set("channel")(option?.value || "")}
                placeholder="Choose a channel"
              />
            </Stack>
          </Inline>
          <Stack space="space.050">
            <Label labelFor="placement-date">Broadcast date</Label>
            <DatePicker
              id="placement-date"
              value={form.broadcastDate}
              onChange={set("broadcastDate")}
              dateFormat="YYYY-MM-DD"
              placeholder="YYYY-MM-DD"
            />
          </Stack>
          <ButtonGroup label="Save placement">
            <LoadingButton
              appearance="primary"
              isDisabled={!complete}
              isLoading={busy === "save"}
              onClick={() => run("savePlacement", { placement: form }, "save")}
            >
              Save and check
            </LoadingButton>
            {placement && (
              <Button appearance="subtle" onClick={cancel}>
                Cancel
              </Button>
            )}
          </ButtonGroup>
        </Stack>
      )}

      {error && (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      )}
    </Stack>
  );
};

export default IssuePanel;
