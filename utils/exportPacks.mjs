import { extractPack } from "@foundryvtt/foundryvtt-cli";
import { promises as fs } from "fs";
import path from "path";

const PACKAGE_ID = process.cwd();
const yaml = false;
const expandAdventures = true;
const folders = true;

const packs = await fs.readdir("./packs");
for (const pack of packs) {
  if (pack.startsWith(".")) continue;
  if (pack.startsWith("_")) continue;
  console.log("Unpacking " + pack);
  await extractPack(
    `${PACKAGE_ID}/packs/${pack}`,
    `${PACKAGE_ID}/packs/_source/${pack}`,
    {
      yaml,
      transformName,
      transformFolderName,
      expandAdventures,
      folders,
      clean: true
    }
  );
}

function transformName(doc, context) {
  // skip folders, use the default name
  if (context.documentType === "Folder") return undefined;

  // just use the document name, no ID
  let name = `${doc.name ? `${getSafeFilename(doc.name)}` : doc._id}.${yaml ? "yml" : "json"}`;
  if ( context.folder ) name = path.join(context.folder, name);
  return name;
}

function transformFolderName(doc, context) {
  // just use the folder's name, no ID
  return doc.name ? getSafeFilename(doc.name) : doc._id;
}

function getSafeFilename(filename) {
  return filename.replace(/[^a-zA-Z0-9А-я]/g, '_');
}