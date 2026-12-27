import { mkdir, readdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";

const root = "public/images";
const folders = ["blog", "brands", "collections", "editorial", "explainers", "hero", "journal", "shop"];
const jobs = [["brand/logo.png", 480]];
for (const folder of folders) {
  for (const name of await readdir(join(root, folder))) {
    if (!name.endsWith(".jpg")) continue;
    const file = join(folder, name);
    const { width } = await sharp(join(root, file)).metadata();
    for (const size of [480, 960, 1600]) {
      jobs.push([file, size]);
      if (width <= size) break;
    }
  }
}

async function generate() {
  while (jobs.length) {
    const [file, width] = jobs.pop();
    const input = join(root, file);
    const output = join(root, "responsive", String(width), file + ".webp");
    const existing = await stat(output).catch(() => undefined);
    if (existing && existing.mtimeMs > (await stat(input)).mtimeMs) continue;
    await mkdir(dirname(output), { recursive: true });
    await sharp(input).rotate().resize({ width, withoutEnlargement: true })
      .webp({ quality: file.endsWith(".png") ? 92 : 79 }).toFile(output);
  }
}

await Promise.all([generate(), generate(), generate()]);
