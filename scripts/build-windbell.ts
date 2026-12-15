import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const GAME_DIR = path.join("src", "games", "windbell");
const LICENSED_PACKAGES = ["three", "peerjs"] as const;

async function readLicenses(): Promise<string> {
  const blocks = await Promise.all(
    LICENSED_PACKAGES.map(async (name) => {
      const text = await readFile(path.join("node_modules", name, "LICENSE"), "utf8");
      return `${name}\n${text}`;
    }),
  );
  return blocks.join("\n");
}

async function buildGame(): Promise<void> {
  const result = await build({
    entryPoints: [path.join(GAME_DIR, "main.ts")],
    bundle: true,
    minify: true,
    write: false,
    legalComments: "inline",
  });
  const js = result.outputFiles[0].text;
  const html = await readFile(path.join(GAME_DIR, "index.html"), "utf8");
  const licenses = await readLicenses();

  const output = html.replace(
    /<script src="game.js"><\/script>/,
    () => "<script>" + js.replace(/<\/script/gi, "<\\/script") + "</script><!--" + licenses + "-->",
  );

  const target = path.join(GAME_DIR, "Windbell.html");
  await writeFile(target, output);
  console.info(`Wrote ${target} (${output.length} characters)`);
}

buildGame().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});