// Benchmark + correctness: program.mjs (the judged text, paths pointed
// at a temp dir) vs a naive split+Set reference, byte-for-byte.
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

mkdirSync("/tmp/csvbench/input", { recursive: true });
mkdirSync("/tmp/csvbench/output", { recursive: true });
const prog = readFileSync("program.mjs", "utf8")
  .replaceAll("/input", "/tmp/csvbench/input")
  .replaceAll("/output", "/tmp/csvbench/output");
writeFileSync("/tmp/csvbench/program.mjs", prog);

function gen(rows, dupRate, seed) {
  let s = seed >>> 0;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const uniq = Math.max(1, Math.round(rows * (1 - dupRate)));
  const pool = [];
  for (let i = 0; i < uniq; i++)
    pool.push(`${i},user${i}@example.com,${(rnd() * 1e6) | 0},city${i % 500},${(rnd() * 100).toFixed(2)}`);
  const lines = ["id,email,score,city,amount"];
  for (let i = 0; i < rows; i++) lines.push(pool[(rnd() * uniq) | 0]);
  return lines.join("\n") + "\n";
}

function naive(text) {
  const seen = new Set(), out = [];
  for (const line of text.split("\n")) {
    const l = line.endsWith("\r") ? line.slice(0, -1) : line;
    if (seen.has(l)) continue;
    seen.add(l);
    out.push(l);
  }
  if (out[out.length - 1] === "") out.pop();
  return out.length ? out.join("\n") + "\n" : "";
}

for (const [rows, dup] of [[100000, 0.5], [1000000, 0.5], [1000000, 0.9], [1000000, 0.0]]) {
  const csv = gen(rows, dup, 42 + rows);
  writeFileSync("/tmp/csvbench/input/big.in", csv);
  let t = performance.now();
  const ref = naive(csv);
  const naiveMs = performance.now() - t;
  t = performance.now();
  execFileSync("node", ["/tmp/csvbench/program.mjs"]);
  const entryMs = performance.now() - t;
  const got = readFileSync("/tmp/csvbench/output/big.out", "utf8");
  console.log(`rows=${rows} dup=${dup} bytes=${csv.length} naive=${naiveMs.toFixed(0)}ms program(incl cold start+IO)=${entryMs.toFixed(0)}ms match=${got === ref}`);
  if (got !== ref) { console.error("MISMATCH"); process.exit(1); }
}

const cases = [
  ["a,b\n1,2\n1,2\n3,4\n", "a,b\n1,2\n3,4\n"],
  ["a,b\r\n1,2\r\n1,2\n", "a,b\n1,2\n"],
  ["only,header\n", "only,header\n"],
  ["h\n1\n1\nh\n2\n", "h\n1\n2\n"],
  ["h\n1\n2", "h\n1\n2\n"],
  ["h\n\n1\n\n2\n", "h\n\n1\n2\n"],
];
for (const [input, want] of cases) {
  writeFileSync("/tmp/csvbench/input/t.in", input);
  execFileSync("node", ["/tmp/csvbench/program.mjs"]);
  const got = readFileSync("/tmp/csvbench/output/t.out", "utf8");
  if (got !== want) {
    console.error("EDGE FAIL", JSON.stringify(input), JSON.stringify(got), JSON.stringify(want));
    process.exit(1);
  }
}
console.log(`edge cases: ${cases.length}/${cases.length} pass`);
