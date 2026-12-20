import React from "react";
import ForgeReconciler from "@forge/react";

import IssuePanel from "./IssuePanel.jsx";
import ProjectPage from "./ProjectPage.jsx";

// One resource serves both Jira surfaces declared in manifest.yml.
const App = () => {
  const context = useProductContext();
  if (!context) {
    return <Spinner label="Loading" />;
  }
  return context.extension?.type === "jira:issuePanel" ? <IssuePanel /> : <ProjectPage />;
};

ForgeReconciler.render(
  <React.StrictMode>
    <ProjectPage />
  </React.StrictMode>,
);
