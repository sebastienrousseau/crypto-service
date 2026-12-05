// SPDX-License-Identifier: Apache-2.0 OR MIT

import fs from "node:fs";
import path from "node:path";

/**
 * Version of this package, read from its package.json at runtime so the
 * advertised `serverInfo.version` cannot drift from the release. The file
 * sits one level above both `src/` (ts-node) and `dist/` (compiled).
 */
export const SERVER_VERSION: string = (
  JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"),
  ) as { version: string }
).version;
