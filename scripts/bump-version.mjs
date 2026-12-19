#!/usr/bin/env node
// Usage: node scripts/bump-version.mjs <patch|minor|major|x.y.z>
// Bumps the app version in mobile/app.json and increments android.versionCode.
// Prints the new version as the last line, and writes version/code to $GITHUB_OUTPUT when set.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const arg = process.argv[2] ?? "patch";
const appPath = new URL("../mobile/app.json", import.meta.url);
const app = JSON.parse(readFileSync(appPath, "utf8"));

const [maj, min, pat] = String(app.expo.version).split(".").map(Number);
let next;
if (/^\d+\.\d+\.\d+$/.test(arg)) next = arg;
else if (arg === "major") next = `${maj + 1}.0.0`;
else if (arg === "minor") next = `${maj}.${min + 1}.0`;
else if (arg === "patch") next = `${maj}.${min}.${pat + 1}`;
else {
  console.error("Use patch, minor, major or an explicit x.y.z");
  process.exit(1);
}

const code = (app.expo.android.versionCode ?? 0) + 1;
app.expo.version = next;
app.expo.android.versionCode = code;
writeFileSync(appPath, JSON.stringify(app, null, 2) + "\n");
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${next}\ncode=${code}\n`);
console.log(`${next} (versionCode ${code})`);
