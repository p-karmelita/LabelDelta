import React, { useState } from "react";
import {
  Button,
  Modal,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@forge/react";
import { call } from "./api.js";

/** Add an asset, or edit one when `asset` is given. Grants are kept on edit. */
const AssetModal = ({ asset, onClose }) => {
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
        <ModalFooter>
          <Button appearance="subtle" onClick={onClose}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
  );
};

export default AssetModal;
