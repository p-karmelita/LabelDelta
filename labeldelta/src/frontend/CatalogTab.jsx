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