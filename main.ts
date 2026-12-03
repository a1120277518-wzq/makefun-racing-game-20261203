// Lantern Bay Grand Prix — make.fun hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes dossier.json.
// If vendor/makefun-game.ts (the kit library, copied unchanged) is present, its
// buildDossier is used; otherwise a compatible dossier is written directly.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

for (const required of ["game/index.html", "screenshots"]) {
  if (!existsSync(join(root, required))) {
    console.error(`missing ${required}`);
    process.exit(1);
  }
}
const shots = readdirSync(join(root, "screenshots")).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort();
if (shots.length < 3 || shots.length > 4) {
  console.error(`need 3 or 4 screenshots, found ${shots.length}`);
  process.exit(1);
}
for (const s of shots) {
  const size = statSync(join(root, "screenshots", s)).size;
  if (size > 256 * 1024) {
    console.error(`screenshot ${s} is ${size} bytes, over 256 KiB`);
    process.exit(1);
  }
}

// /output is a mount point in the grader: clear its contents, never remove it.
mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) rmSync(join(out, name), { recursive: true, force: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
function makeReadable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) makeReadable(full);
    else chmodSync(full, 0o644);
  }
}
makeReadable(join(out, "game"));
makeReadable(join(out, "screenshots"));

function listFiles(dir: string, base = dir): { path: string; bytes: number }[] {
  const rows: { path: string; bytes: number }[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) rows.push(...listFiles(full, base));
    else rows.push({ path: relative(base, full), bytes: statSync(full).size });
  }
  return rows;
}

const vendorPath = join(root, "vendor", "makefun-game.ts");
if (existsSync(vendorPath)) {
  const lib = await import(vendorPath);
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  writeFileSync(join(out, "dossier.json"), lib.buildDossier(out, caps));
} else {
  const files = listFiles(out);
  const dossier = {
    title: "Lantern Bay Grand Prix",
    summary:
      "Original top-down canvas racing game: 3 laps of a harbour circuit against 3 AI rivals, " +
      "with lap counter, position, speed readout, off-road slowdown and a chequered finish line.",
    controls: "Arrow keys / WASD to drive, mouse hold to steer, Enter to start, R to reset.",
    files,
    screenshots: shots.map((s) => `screenshots/${s}`),
    totalBytes: files.reduce((a, f) => a + f.bytes, 0),
  };
  writeFileSync(join(out, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n");
}
chmodSync(join(out, "dossier.json"), 0o644);
console.log(`handed in game/ + ${shots.length} screenshots + dossier.json to ${out}`);
