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
