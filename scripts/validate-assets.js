const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const indexPath = path.join(root, "index.html");

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

assert(fs.existsSync(indexPath), "index.html is missing");
const html = fs.readFileSync(indexPath, "utf8");

const assetMatches = [
  ...html.matchAll(/<link[^>]*href="([^"]+)"/g),
  ...html.matchAll(/<script[^>]*src="([^"]+)"/g),
];

assert(assetMatches.length > 0, "No linked assets found in index.html");

assetMatches.forEach((match) => {
  const assetPath = match[1];
  if (assetPath.startsWith("http")) {
    return;
  }
  const resolved = path.join(root, assetPath);
  assert(fs.existsSync(resolved), `Asset not found: ${assetPath}`);
});

const requiredIds = [
  "clock",
  "weather",
  "speed",
  "limit",
  "notch",
  "signal",
  "throttle",
  "brake",
  "gradient",
  "distance",
  "next-stop",
  "punctuality",
  "comfort",
  "energy",
  "timetable",
  "train",
  "stations",
  "tip",
];

requiredIds.forEach((id) => {
  assert(html.includes(`id=\"${id}\"`), `Missing required id: ${id}`);
});

console.log("Asset validation passed.");
