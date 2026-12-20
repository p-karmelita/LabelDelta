import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Heading,
  SectionMessage,
  Spinner,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
} from "@forge/react";

import { call } from "./api.js";
import CatalogTab from "./CatalogTab.jsx";
import PlacementsTab from "./PlacementsTab.jsx";

const ProjectPage = () => {
  const [meta, setMeta] = useState(null);
  const [assets, setAssets] = useState([]);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      cancelled = true;
      setError("Jira did not return the rights catalog within 25 seconds.");
    }, 25000);
    call("getCatalog")
      .then((result) => {
        if (!result?.meta || !Array.isArray(result.assets)) {
          throw new Error("The rights catalog response was incomplete.");
        }
        if (!cancelled) {
          setAssets(result.assets);
          setMeta(result.meta);
        }
      })
      .catch((failure) => {
        if (!cancelled) {
          setError(failure.message);
        }
      })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [attempt]);

  if (error) {
    return (
      <SectionMessage appearance="error" title="LabelDelta did not load">
        <Text>{error}</Text>
        <Button onClick={() => {
          setError(null);
          setAttempt((current) => current + 1);
        }}>Retry</Button>
      </SectionMessage>
    );
  }
  if (!meta) {
    return <Spinner label="Loading the rights catalog" />;
  }

  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Heading size="large">LabelDelta</Heading>
        <Text>Licensed assets, the grants that cover them, and where this project uses them.</Text>
      </Stack>
      <Tabs id="labeldelta-tabs" shouldUnmountTabPanelOnChange>
        <TabList>
          <Tab>Rights catalog</Tab>
          <Tab>Placements</Tab>
        </TabList>
        <TabPanel>
          <Box paddingBlockStart="space.200">
            <CatalogTab meta={meta} assets={assets} setAssets={setAssets} />
          </Box>
        </TabPanel>
        <TabPanel>
          <Box paddingBlockStart="space.200">
            <PlacementsTab meta={meta} />
          </Box>
        </TabPanel>
      </Tabs>
    </Stack>
  );
};

export default ProjectPage;
