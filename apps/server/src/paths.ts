import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

export const paths = {
  root,
  data: join(root, "data"),
  uploadDir: join(root, "data/uploads"),
  seedDir: join(root, "data/seed"),
  webDist: join(root, "apps/web/dist"),
};
