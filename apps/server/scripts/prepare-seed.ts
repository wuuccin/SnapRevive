import "dotenv/config";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { analyzeImage } from "../src/lib/vision";
import { embedTexts } from "../src/lib/embedding";
import { paths } from "../src/paths";
import { shotText } from "../src/pipeline";

const imagesDir = join(paths.seedDir, "images");
const resultsDir = join(paths.seedDir, "results");

await mkdir(resultsDir, { recursive: true });
const files = (await readdir(imagesDir)).filter((file) =>
  [".png", ".jpg", ".jpeg", ".webp"].includes(extname(file).toLowerCase()),
);

let done = 0;
for (const file of files) {
  const key = basename(file, extname(file));
  const target = join(resultsDir, `${key}.json`);
  try {
    await readFile(target);
    console.log(`skip ${file}`);
    continue;
  } catch {
    // 不存在则继续生成
  }

  const buffer = await readFile(join(imagesDir, file));
  const mime = extname(file).toLowerCase() === ".png" ? "image/png" : "image/jpeg";
  const vision = await analyzeImage(buffer.toString("base64"), mime);
  const [embedding] = await embedTexts([shotText(vision.fields)]);
  await writeFile(target, JSON.stringify({ fields: vision.fields, embedding, raw: vision.raw }, null, 2));
  done++;
  console.log(`done ${file}`);
}

console.log(`prepared ${done} / ${files.length}`);
