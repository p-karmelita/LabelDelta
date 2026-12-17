import React from "react";
import ForgeReconciler, { Spinner, useProductContext } from "@forge/react";

import IssuePanel from "./IssuePanel.jsx";
import ProjectPage from "./ProjectPage.jsx";

// One resource serves both Jira surfaces declared in manifest.yml.
const App = () => {
  const context = useProductContext();
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    invoke("getStatus")
      .then((result) => {
        if (!cancelled) {
          setStatus(result);
        }
      })
      .catch((invokeError) => {
        if (!cancelled) {
          setError(invokeError?.message || "The resolver did not respond.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const moduleType = context?.extension?.type;
  const issueKey = context?.extension?.issue?.key;
  const projectKey = context?.extension?.project?.key;

  return (
    <Stack space="space.150">
      <Heading size="medium">LabelDelta</Heading>
      <Lozenge appearance="inprogress">Scaffold</Lozenge>
      {moduleType === "jira:issuePanel" ? (
        <Text>
          License check for {issueKey || "this work item"}. Country, channel,
          and broadcast date will be edited here.
        </Text>
      ) : (
        <Text>
          Rights catalog for {projectKey || "this project"}. Licensed assets
          and grants will be added here.
        </Text>
      )}
      <Text>
        {error
          ? error
          : status
            ? status.message
            : "Contacting the resolver…"}
      </Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
