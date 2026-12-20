import React, { useState } from "react";
import { Link, LoadingButton, SectionMessage, Stack, Text } from "@forge/react";
import { call } from "./api.js";

export default function ReleaseReview() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function review() {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      setResult(await call("reviewRelease"));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Stack space="space.100">
      <LoadingButton isLoading={loading} isDisabled={loading} onClick={review}>
        {result ? "Refresh linked work" : "Check linked work with Teamwork Graph"}
      </LoadingButton>
      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
      {result && (
        <>
          {result.graph !== "visible" && (
            <SectionMessage appearance="warning">
              <Text>{result.graph === "partial"
                ? "Partial review. Some items were unavailable or exceeded the eight-item limit."
                : "Teamwork Graph is unavailable. Only the current work item was checked."}</Text>
            </SectionMessage>
          )}
          {result.graph === "visible" && !result.related.length && (
            <Text>No related work items visible. Graph permissions may limit results.</Text>
          )}
          {result.related.map((item) => (
            <SectionMessage key={item.workItem} appearance={
              item.verdict === "covered" ? "success" :
                item.verdict === "no_placement" ? "information" : "warning"
            }>
              <Link href={`/browse/${item.workItem}`} openNewTab>{item.workItem}</Link>
              <Text>{item.title}</Text>
              <Text>{item.summary}</Text>
              {!!item.alternativeChannels.length && (
                <Text>Covered on the same date in the same country: {item.alternativeChannels.join(", ")}</Text>
              )}
            </SectionMessage>
          ))}
        </>
      )}
    </Stack>
  );
}
