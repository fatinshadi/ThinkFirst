// Tests the filler guard and checks the backend and frontend copies are identical.
// Run: node scripts/test-filler.mjs   (exit code 1 if anything fails)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pull = (file) => {
  const src = fs.readFileSync(path.join(root, file), "utf8");
  const m = src.match(/\/\/ FILLER-CHECK START[^\n]*\n([\s\S]*?)\/\/ FILLER-CHECK END/);
  if (!m) throw new Error("Markers not found in " + file);
  return m[1];
};
const backendSrc = pull("backend/index.mjs");
const frontendSrc = pull("frontend/app.js");
const load = (src) => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.f = looksLikeFiller;", ctx);
  return ctx.f;
};
const fb = load(backendSrc);
const ff = load(frontendSrc);

const GOOD = // the demo draft used in the video
  "Banning AI writing tools at Malaysian universities will not work, because students can already use them on their phones " +
  "and detectors often flag honest work. A better approach is to teach students to question AI output: lecturers could ask " +
  "students to submit their own outline and explain one counterargument in class. That keeps the thinking with the student.";
const WEAK = // the weak circular draft that scored 1/10 in the live test: it must still be allowed
  "AI writing tools should be banned because they are bad. They are bad because they should not be allowed. " +
  "Everyone knows this is true, so universities must ban them now.";
const PARTYROCK = // the team's own PartyRock test draft
  "In this modern world that act as a sanctuary for the development of artificial intteligents (AIs), banning AI usage in the university is not efficient. I have no idea..";
const BM = "Universiti perlu mengajar pelajar berfikir secara kritis kerana larangan sahaja tidak berkesan, dan pelajar masih boleh menggunakan telefon mereka untuk mencari bantuan.";
const SENT = "Banning these tools will not work because students always find a way around them.";

const cases = [
  ["demo draft (55 words)", GOOD, false],
  ["weak circular draft (30 words)", WEAK, false],
  ["PartyRock test draft", PARTYROCK, false],
  ["Bahasa Melayu draft", BM, false],
  ["one word repeated 25 times", Array(25).fill("blah").join(" "), true],
  ["two words alternating", Array(15).fill("ok fine").join(" "), true],
  ["same sentence pasted 3 times", [SENT, SENT, SENT].join(" "), true],
  ["same sentence pasted twice", [SENT, SENT].join(" "), true],
  ["filler word dominates (the x12 + 8 words)", "the the the the the the the the the the the the one two three four five six seven eight", true],
  ["symbols only", Array(22).fill("--").join(" "), true],
  ["empty", "", true],
];

let bad = 0;
for (const [name, text, want] of cases) {
  const a = fb(text), b = ff(text);
  const ok = a === want && b === want;
  if (!ok) bad++;
  console.log((ok ? "PASS " : "FAIL ") + name + " -> backend=" + a + " frontend=" + b + " expected=" + want);
}
const same = backendSrc.trim() === frontendSrc.trim();
console.log((same ? "PASS " : "FAIL ") + "backend and frontend copies are identical");
if (!same) bad++;
console.log(bad ? bad + " FAILED" : "ALL PASSED");
process.exit(bad ? 1 : 0);
