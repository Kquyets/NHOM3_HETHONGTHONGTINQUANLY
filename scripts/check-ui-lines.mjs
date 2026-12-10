import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const MAX_UI_LINES = 600;
const ROOTS = ["src/app", "src/components"];
const violations = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      walk(fullPath);
      continue;
    }
    if (!entry.endsWith(".tsx") || entry.endsWith(".test.tsx")) continue;
    const content = readFileSync(fullPath, "utf8");
    const lineCount = content.split(/\r?\n/).length;
    if (lineCount > MAX_UI_LINES) {
      violations.push({
        file: relative(process.cwd(), fullPath),
        lineCount,
      });
    }
  }
}

for (const root of ROOTS) {
  walk(join(process.cwd(), root));
}

if (violations.length > 0) {
  console.error(`UI line limit check failed (max ${MAX_UI_LINES} lines):`);
  for (const v of violations.sort((a, b) => b.lineCount - a.lineCount)) {
    console.error(`  - ${v.file}: ${v.lineCount} lines`);
  }
  process.exit(1);
}

console.log(`All UI files in ${ROOTS.join(", ")} are within ${MAX_UI_LINES} lines.`);
