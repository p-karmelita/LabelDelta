import { kvs, WhereConditions } from "@forge/kvs";

import { createCatalog } from "./catalog.js";

export const catalog = createCatalog({
  kvs,
  beginsWith: WhereConditions.beginsWith,
});
