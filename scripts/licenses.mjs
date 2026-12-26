// Adds what the licences ask for to the built site: their texts, and the source code of the last commit.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
const parts = Object.keys(dependencies).map((name) => {
  const folder = `node_modules/${name}`;
  const { version, homepage = "" } = JSON.parse(readFileSync(`${folder}/package.json`, "utf8"));
  // Film Lab has more parts inside, and ships one file with all their licences.
  const file = name === "@risan/filmlab" ? "dist/licenses.txt" : "LICENSE";

  return `${name} ${version}\n${homepage}\n\n${readFileSync(`${folder}/${file}`, "utf8")}`;
});
const own = `Carousel Lab\nhttps://carousellab.risanb.com/source.zip\n\n${readFileSync("LICENSE", "utf8")}`;
const photos = readFileSync("public/samples/about.txt", "utf8");

writeFileSync("dist/licenses.txt", [own, photos, ...parts].join(`\n\n${"=".repeat(100)}\n\n`));
execFileSync("git", ["archive", "--format=zip", "--output=dist/source.zip", "HEAD"]);
