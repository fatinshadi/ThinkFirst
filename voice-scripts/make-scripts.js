// Builds the voice-over scripts for an external AI voice tool from the demo video's narration and timings.
// Run: node make-scripts.js   (reads ../demo-video/narration.json and ../demo-video/out/captions.srt)
const fs = require("fs");
const path = require("path");

const here = __dirname;
const video = path.join(here, "..", "demo-video");
const lines = JSON.parse(fs.readFileSync(path.join(video, "narration.json"), "utf8"));
const byCap = Object.fromEntries(lines.map((l) => [l.cap, l]));

// Parse the SRT to get each line's start/end in the finished video (in play order).
const srt = fs.readFileSync(path.join(video, "out", "captions.srt"), "utf8").replace(/\r/g, "").trim().split(/\n\n+/);
const toSec = (t) => { const [h, m, s] = t.replace(",", ".").split(":"); return +h * 3600 + +m * 60 + +s; };
const cues = srt.map((block) => {
  const [, time, ...text] = block.split("\n");
  const [a, b] = time.split(" --> ");
  return { start: toSec(a), end: toSec(b), cap: text.join(" ") };
});
const mmss = (x) => `${String(Math.floor(x / 60)).padStart(2, "0")}:${(x % 60).toFixed(1).padStart(4, "0")}`;

const linesDir = path.join(here, "lines");
fs.mkdirSync(linesDir, { recursive: true });
let full =
  "ThinkFirst demo video - voice-over script\n" +
  "Total video length: about 2 min 12 s. Read each line in order. Keep each clip close to its target length.\n" +
  "Tone: friendly, clear, confident, like a student presenting to judges. Normal speed.\n\n";
cues.forEach((c, i) => {
  const l = byCap[c.cap];
  if (!l) throw new Error("No narration line for caption: " + c.cap);
  const n = String(i + 1).padStart(2, "0");
  const name = `${n}_${l.id}`;
  const target = Math.max(1.5, c.end - c.start);
  fs.writeFileSync(path.join(linesDir, name + ".txt"), l.say + "\n");
  full += `${n}. [starts ${mmss(c.start)}, aim for about ${target.toFixed(1)} s]  file: ${name}\n    ${l.say}\n\n`;
});
fs.writeFileSync(path.join(here, "full-script.txt"), full);
console.log("wrote " + cues.length + " line files + full-script.txt");
