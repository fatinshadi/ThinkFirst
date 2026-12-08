// Puts the ElevenLabs voice clips (audio/01_c1.mp3 ... 14_c5.mp3) onto the captions-only demo video.
// Each clip starts at its caption's start time. Output: final/CA26_She++_UNIMAS_Demo.mp4
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const here = __dirname;
const video = path.join(here, "..", "demo-video");
const tools = path.join(video, "tools");
const bin = (name) => {
  for (const d of fs.readdirSync(tools)) {
    const p = path.join(tools, d, "bin", name);
    if (fs.existsSync(p)) return p;
  }
  throw new Error(name + " not found");
};
const FF = bin("ffmpeg.exe"), FP = bin("ffprobe.exe");
const run = (exe, args) => execFileSync(exe, args, { stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
const seconds = (file) => parseFloat(run(FP, ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file]));

const lines = JSON.parse(fs.readFileSync(path.join(video, "narration.json"), "utf8"));
const byCap = Object.fromEntries(lines.map((l) => [l.cap, l]));
const srt = fs.readFileSync(path.join(video, "out", "captions.srt"), "utf8").replace(/\r/g, "").trim().split(/\n\n+/);
const toSec = (t) => { const [h, m, s] = t.replace(",", ".").split(":"); return +h * 3600 + +m * 60 + +s; };
const cues = srt.map((block, i) => {
  const [, time, ...text] = block.split("\n");
  const l = byCap[text.join(" ")];
  if (!l) throw new Error("No narration line for caption " + (i + 1));
  return { start: toSec(time.split(" --> ")[0]), name: String(i + 1).padStart(2, "0") + "_" + l.id };
});

const src = path.join(video, "out", "CA26_She++_UNIMAS_Demo_captions-only.mp4");
const total = seconds(src);
const audioDir = path.join(here, "audio");
const clipFile = (name) => {
  for (const ext of [".mp3", ".wav", ".m4a"]) { const p = path.join(audioDir, name + ext); if (fs.existsSync(p)) return p; }
  throw new Error("Missing clip: " + name);
};

const report = [];
const inputs = [], filters = [];
cues.forEach((c, i) => {
  const file = clipFile(c.name);
  const len = seconds(file);
  const nextStart = i + 1 < cues.length ? cues[i + 1].start : total;
  const room = Math.max(0.5, nextStart - c.start - 0.15);
  // Speed up only if the clip would run into the next line (max 20% faster, so it still sounds natural).
  const tempo = len > room ? Math.min(1.2, len / room) : 1;
  const fits = len / tempo <= room + 0.05;
  report.push({ clip: path.basename(file), starts: +c.start.toFixed(2), seconds: +len.toFixed(2), room: +room.toFixed(2), speedUp: +tempo.toFixed(3), fits });
  inputs.push("-i", file);
  const d = Math.round(c.start * 1000);
  filters.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo${tempo > 1 ? `,atempo=${tempo.toFixed(4)}` : ""},adelay=${d}|${d}[a${i}]`);
});
filters.push(cues.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${cues.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,apad,atrim=0:${total.toFixed(3)}[mix]`);

const outDir = path.join(here, "final");
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, "CA26_She++_UNIMAS_Demo.mp4");
execFileSync(FF, ["-nostdin", "-y", "-hide_banner", "-loglevel", "error", "-i", src, ...inputs,
  "-filter_complex", filters.join(";").replace(/\[(\d+):a\]/g, (m, n) => `[${+n + 1}:a]`),
  "-map", "0:v", "-map", "[mix]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out],
  { stdio: ["ignore", "inherit", "inherit"] });

const result = { output: out, seconds: +seconds(out).toFixed(1), sizeMB: +(fs.statSync(out).size / 1048576).toFixed(1), clips: report };
fs.writeFileSync(path.join(outDir, "mix-report.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
