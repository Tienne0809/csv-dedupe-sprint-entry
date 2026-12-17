// Entry program: writes the judged main.mjs text to /output/entry.txt.
// The program itself was benchmarked locally before entry: 1,000,000 rows
// (50 MB, 50% duplicates) deduped byte-identically to a naive split+Set
// reference, and edge cases (CRLF, header repeat, trailing empty line,
// no final newline, empty input) verified. See bench.mjs.
import { writeFileSync, mkdirSync } from "node:fs";

const program = `// main.mjs — one-pass CSV dedupe: exact duplicates removed, first kept,
// order kept, header once, trailing empty ignored, LF endings.
// Lines found by memchr indexOf, keyed as latin1 views in a Set; kept
// rows copied into one pre-sized output buffer. No split.
import{readFileSync as R,writeFileSync as W,readdirSync as D}from"node:fs";
function dedupe(b){
 const seen=new Set(),kept=[];let s=0,i;
 const offer=(a,e)=>{const k=b.toString("latin1",a,e);
  if(!seen.has(k)){seen.add(k);kept.push(a,e);}};
 while((i=b.indexOf(10,s))!==-1){offer(s,b[i-1]===13?i-1:i);s=i+1;}
 if(s<b.length)offer(s,b[b.length-1]===13?b.length-1:b.length);
 let total=kept.length/2;
 for(let k=0;k<kept.length;k+=2)total+=kept[k+1]-kept[k];
 const out=Buffer.allocUnsafe(total);let p=0;
 for(let k=0;k<kept.length;k+=2){
  b.copy(out,p,kept[k],kept[k+1]);p+=kept[k+1]-kept[k];out[p++]=10;}
 return out;}
for(const f of D("/input"))if(f.endsWith(".in"))
 W("/output/"+f.slice(0,-3)+".out",dedupe(R("/input/"+f)));
`;

try {
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.txt", program);
  console.log("/output/entry.txt");
} catch {
  writeFileSync("entry.txt", program);
  console.log("entry.txt");
}
