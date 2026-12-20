import React, { useEffect, useState } from "react";
import {
  Button,
  DynamicTable,
  Inline,
  Link,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from "@forge/react";

import { call } from "./api.js";
import { gapText, isCovered, VerdictLozenge } from "./CheckResult.jsx";

const HEAD = {
  cells: [
    { key: "key", content: "Work item" },
    { key: "asset", content: "Asset" },
    { key: "placement", content: "Placement" },
    { key: "date", content: "Broadcast date", isSortable: true },
    { key: "verdict", content: "License", isSortable: true },
    { key: "detail", content: "Detail" },
  ],
};

const detail = (check, reasonText) => {
  if (isCovered(check)) {
    return check.matches.map((grant) => grant.licensee).join(", ");
  }
  if (!check.gaps.length) {
    return check.summary;
  }
  return check.gaps.map((gap) => `${gap.licensee}: ${gapText(gap, reasonText)}`).join(" ");
};
