import React, { useEffect, useState } from "react";
import {
  Box,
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

const ProjectPage = () => {
  const [meta, setMeta] = useState(null);
  const [assets, setAssets] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    call("getCatalog")
      .then((result) => {
        if (!cancelled) {
          setAssets(result.assets);
          setMeta(result.meta);
        }
      })
      .catch((failure) => {
        if (!cancelled) {
          setError(failure.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <SectionMessage appearance="error" title="LabelDelta did not load">
        <Text>{error}</Text>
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
    </Stack>
  );
};

export default ProjectPage;
