// Fails if an APK still contains classes from a proprietary SDK. Usage: node scripts/check-foss-apk.mjs app.apk
import { execFileSync } from "node:child_process";

const apk = process.argv[2];
if (!apk) throw new Error("usage: check-foss-apk.mjs <apk>");
const BANNED = ["com/google/android/gms/", "com/google/firebase/", "com/google/android/ump/", "com/razorpay/", "com/google/android/play/"];

const dex = execFileSync("unzip", ["-p", apk, "classes*.dex"], { maxBuffer: 1024 ** 3 });
const found = BANNED.filter((p) => dex.includes(`L${p}`));
if (found.length) {
  console.error(`Proprietary classes in ${apk}: ${found.join(", ")}`);
  process.exit(1);
}
console.log(`${apk}: no proprietary SDK classes found`);
