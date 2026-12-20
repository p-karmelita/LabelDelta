import React, { useState } from "react";
import {
  Button,
  Label,
  LoadingButton,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  SectionMessage,
  RadioGroup,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { call } from "./api.js";

/** Add an asset, or edit one when `asset` is given. Grants are kept on edit. */
const AssetModal = ({ meta, asset, onSaved, onClose }) => {
  const [form, setForm] = useState({
    title: asset?.title || "",
    assetType: asset?.assetType || meta.assetTypes[0],
    rightsHolder: asset?.rightsHolder || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const set = (field) => (event) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const saved = asset
          ? await call("updateAsset", { assetId: asset.id, asset: form })
          : await call("createAsset", { asset: form });
      onSaved(saved);
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  };

  return (
      <Modal onClose={onClose}>
        <ModalHeader>
          <ModalTitle>{asset ? "Edit asset" : "Add asset"}</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Stack space="space.150">
            <Stack space="space.050">
              <Label labelFor="asset-title">Title</Label>
              <Textfield id="asset-title" value={form.title} onChange={set("title")} maxLength={160} />
            </Stack>
            <Stack space="space.050">
              <Label labelFor="asset-type">Type</Label>
              <RadioGroup
                  name="asset-type"
                  options={meta.assetTypes.map((type) => ({ name: "asset-type", label: type, value: type }))}
                  value={form.assetType}
                  onChange={set("assetType")}
              />
            </Stack>
            <Stack space="space.050">
              <Label labelFor="asset-holder">Rights holder</Label>
              <Textfield
                  id="asset-holder"
                  value={form.rightsHolder}
                  onChange={set("rightsHolder")}
                  maxLength={160}
              />
            </Stack>
            {error && (
                <SectionMessage appearance="error">
                  <Text>{error}</Text>
                </SectionMessage>
            )}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button appearance="subtle" onClick={onClose}>
            Cancel
          </Button>
          <LoadingButton
              appearance="primary"
              isLoading={saving}
              isDisabled={!form.title.trim() || !form.rightsHolder.trim()}
              onClick={save}
          >
            {asset ? "Save" : "Add asset"}
          </LoadingButton>
        </ModalFooter>
      </Modal>
  );
};

export default AssetModal;
