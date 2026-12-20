import React, { useState } from "react";
import {
  Button,
  ButtonGroup,
  DynamicTable,
  EmptyState,
  Inline,
  LoadingButton,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  SectionMessage,
  Stack,
  Text,
} from "@forge/react";

import { call } from "./api.js";
import AssetGrants from "./AssetGrants.jsx";
import AssetModal from "./AssetModal.jsx";

const HEAD = {
  cells: [
    { key: "title", content: "Title", isSortable: true },
    { key: "type", content: "Type", isSortable: true },
    { key: "holder", content: "Rights holder", isSortable: true },
    { key: "grants", content: "Grants", isSortable: true },
    { key: "actions", content: "" },
  ],
};

const byTitle = (left, right) =>
    left.title.localeCompare(right.title, "en", { sensitivity: "base" });

/**
 * The rights catalog. Saved changes are applied to local state from what the
 * resolver returns, so the list is right even before storage queries catch up.
 */
const CatalogTab = ({ meta, assets, setAssets }) => {
  const [openId, setOpenId] = useState(null);
  const [editor, setEditor] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const upsert = (saved) =>
      setAssets((current) =>
          [...current.filter((asset) => asset.id !== saved.id), saved].sort(byTitle),
      );

  const run = async (work) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  const loadDemo = () =>
      run(async () => setAssets((await call("loadDemoCatalog")).sort(byTitle)));

  const remove = () =>
      run(async () => {
        const { assetId } = await call("deleteAsset", { assetId: removing.id });
        setAssets((current) => current.filter((asset) => asset.id !== assetId));
        setRemoving(null);
      });

  const open = assets.find((asset) => asset.id === openId);
  if (open) {
    return (
        <AssetGrants meta={meta} asset={open} onChanged={upsert} onBack={() => setOpenId(null)} />
    );
  }

  const rows = assets.map((asset) => ({
    key: asset.id,
    cells: [
      {key: `t:${asset.title.toLowerCase()}`, content: asset.title},
      {key: `y:${asset.assetType}`, content: asset.assetType},
      {key: `h:${asset.rightsHolder.toLowerCase()}`, content: asset.rightsHolder},
      {key: asset.grants.length, content: asset.grants.length},
      {
        key: "actions",
        content: (
            <ButtonGroup label={`Actions for ${asset.title}`}>
              <Button spacing="compact" onClick={() => setOpenId(asset.id)}>
                Grants
              </Button>
              <Button spacing="compact" appearance="subtle" onClick={() => setEditor({asset})}>
                Edit
              </Button>
              <Button spacing="compact" appearance="subtle" onClick={() => setRemoving(asset)}>
                Delete
              </Button>
            </ButtonGroup>
        ),
      },
    ],
  }));

  return (
      <Stack space="space.200">
        {error && (
            <SectionMessage appearance="error">
              <Text>{error}</Text>
            </SectionMessage>
        )}

        {assets.length ? (
            <>
              <Inline spread="space-between" alignBlock="center">
                <Text>
                  {assets.length} {assets.length === 1 ? "asset" : "assets"} in this project's catalog
                </Text>
                <Button appearance="primary" onClick={() => setEditor({})}>
                  Add asset
                </Button>
              </Inline>
              <DynamicTable head={HEAD} rows={rows} rowsPerPage={20} defaultSortKey="title" defaultSortOrder="ASC" />
            </>
            ) : (
                <EmptyState
                    header="No licensed assets yet"
                    description="Add the music, video, and stills this project uses, then record the grants that license them."
                    primaryAction={
                      <Button appearance="primary" onClick={() => setEditor({})}>
                        Add asset
                      </Button>
                    }
                    secondaryAction={
                      <LoadingButton isLoading={busy} onClick={loadDemo}>
                        Load demo catalog
                      </LoadingButton>
                    }
                />
            )}

            <ModalTransition>
                {editor && (
                    <AssetModal
                      meta={meta}
                      asset={editor.asset}
                      onClose={() => setEditor(null)}
                      onSaved={(saved) => {
                          upsert(saved);
                          setEditor(null);
                      }}
                  />
                )}
                {removing && (
                  <Modal onClose={() => setRemoving(null)}>
                      <ModalHeader>
                           <ModalTitle appearance="danger">Delete {removing.title}?</ModalTitle>
                </ModalHeader>
                <ModalBody>
                    <Text>
                        This deletes the asset and its {removing.grants.length}{" "}
                        {removing.grants.length === 1 ? "grant" : "grants"}. Work items that place this
                        asset will show as not covered.
                    </Text>
                </ModalBody>
                <ModalFooter>
                  <Button appearance="subtle" onClick={() => setRemoving(null)}>
                      Cancel
                  </Button>
                  <LoadingButton appearance="danger" isLoading={busy} onClick={remove}>
                      Delete
                  </LoadingButton>
                </ModalFooter>
              </Modal>
                )}
            </ModalTransition>
      </Stack>
  );
};

export default CatalogTab;
