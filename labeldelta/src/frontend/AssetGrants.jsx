import React, { useState } from "react";
import {
    Button,
    DatePicker,
    DynamicTable,
    Heading,
    Inline,
    Label,
    LoadingButton,
    SectionMessage,
    Select,
    Stack,
    Text,
    Textfield,
} from "@forge/react";

import { call, channelOptions, territoryOptions } from "./api.js";

const EMPTY = { licensee: "", territories: [], channels: [], startsOn: "", endsOn: "" };

const HEAD = {
    cells: [
        { key: "licensee", content: "Licensee" },
        { key: "territories", content: "Territories" },
        { key: "channels", content: "Channels" },
        { key: "window", content: "Window" },
        { key: "actions", content: "" },
    ],
};

/** Grants of one asset: the list, and a form to add another. */
const AssetGrants = ({ meta, asset, onChanged, onBack }) => {
    const [form, setForm] = useState(EMPTY);
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState(null);

    const territories = territoryOptions(meta);
    const channels = channelOptions(meta);
    const complete =
        form.licensee.trim() &&
        form.territories.length &&
        form.channels.length &&
        form.startsOn &&
        form.endsOn;

    const run = async (action, name, payload, after) => {
        setBusy(action);
        setError(null);
        try {
            onChanged(await call(name, payload));
            after?.();
        } catch (failure) {
            setError(failure.message);
        } finally {
            setBusy(null);
        }
    };

    const add = () =>
        run(
            "add",
            "addGrant",
            {
                assetId: asset.id,
                grant: {
                    ...form,
                    territories: form.territories.map((option) => option.value),
                    channels: form.channels.map((option) => option.value),
                },
            },
            () => setForm(EMPTY),
        );

    const rows = asset.grants.map((grant) => ({
        key: grant.id,
        cells: [
            { key: "licensee", content: grant.licensee },
            { key: "territories", content: grant.territories.join(", ") },
            { key: "channels", content: grant.channels.join(", ") },
            { key: "window", content: `${grant.startsOn} to ${grant.endsOn}` },
            {
                key: "actions",
                content: (
                    <LoadingButton
                        appearance="subtle"
                        spacing="compact"
                        isLoading={busy === grant.id}
                        onClick={() =>
                            run(grant.id, "deleteGrant", { assetId: asset.id, grantId: grant.id })
                        }
                    >
                        Remove
                    </LoadingButton>
                ),
            },
        ],
    }));

    return (
        <Stack space="space.300">
            <Stack space="space.100" alignInline="start">
                <Button appearance="subtle" iconBefore="arrow-left" onClick={onBack}>
                    Back to catalog
                </Button>
                <Heading size="medium">{asset.title}</Heading>
                <Text>
                    {asset.assetType} · rights held by {asset.rightsHolder}
                </Text>
            </Stack>

            <DynamicTable
                caption="Grants on file"
                head={HEAD}
                rows={rows}
                emptyView={<Text>No grant is on file. Every placement of this asset is not covered.</Text>}
            />

            <Stack space="space.150">
                <Heading size="small">Add a grant</Heading>
                <Stack space="space.050">
                    <Label labelFor="grant-licensee">Licensee</Label>
                    <Textfield
                        id="grant-licensee"
                        value={form.licensee}
                        maxLength={160}
                        onChange={(event) => setForm({ ...form, licensee: event.target.value })}
                    />
                </Stack>
                <Stack space="space.050">
                    <Label labelFor="grant-territories">Territories</Label>
                    <Select
                        inputId="grant-territories"
                        isMulti
                        options={territories}
                        value={form.territories}
                        onChange={(selected) => setForm({ ...form, territories: selected || [] })}
                        placeholder="Worldwide, or one or more countries"
                    />
                </Stack>
                <Stack space="space.050">
                    <Label labelFor="grant-channels">Channels</Label>
                    <Select
                        inputId="grant-channels"
                        isMulti
                        options={channels}
                        value={form.channels}
                        onChange={(selected) => setForm({ ...form, channels: selected || [] })}
                        placeholder="Choose channels"
                    />
                </Stack>
                <Inline space="space.150" shouldWrap>
                    <Stack space="space.050">
                        <Label labelFor="grant-starts">Starts on</Label>
                        <DatePicker
                            id="grant-starts"
                            value={form.startsOn}
                            dateFormat="YYYY-MM-DD"
                            placeholder="YYYY-MM-DD"
                            onChange={(value) => setForm({ ...form, startsOn: value })}
                        />
                    </Stack>
                    <Stack space="space.050">
                        <Label labelFor="grant-ends">Ends on</Label>
                        <DatePicker
                            id="grant-ends"
                            value={form.endsOn}
                            dateFormat="YYYY-MM-DD"
                            placeholder="YYYY-MM-DD"
                            onChange={(value) => setForm({ ...form, endsOn: value })}
                        />
                    </Stack>
                </Inline>
                {error && (
                    <SectionMessage appearance="error">
                        <Text>{error}</Text>
                    </SectionMessage>
                )}
                <Inline>
                    <LoadingButton
                        appearance="primary"
                        isDisabled={!complete}
                        isLoading={busy === "add"}
                        onClick={add}
                    >
                        Add grant
                    </LoadingButton>
                </Inline>
            </Stack>
        </Stack>
    );
};

export default AssetGrants;
