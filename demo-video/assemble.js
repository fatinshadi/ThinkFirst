// Assembles the demo video with ffmpeg: title cards + live recording + captions (+ optional narration).
// Outputs in out/:  CA26_She++_UNIMAS_Demo.mp4 (captions + Windows TTS voice)
//                   CA26_She++_UNIMAS_Demo_captions-only.mp4 (captions, no voice: add your own)
//                   captions.srt, voiceover-script.txt
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const OUT = path.join(__dirname, "out");
const FF = (() => {
  const tools = path.join(__dirname, "tools");
  for (const d of fs.readdirSync(tools)) {
    const p = path.join(tools, d, "bin", "ffmpeg.exe");
    if (fs.existsSync(p)) return p;
  }
  throw new Error("ffmpeg.exe not found under tools/");
})();
// -nostdin + ignored stdin: ffmpeg must never read keystrokes from the terminal.
const ff = (args) => execFileSync(FF, ["-nostdin", "-y", "-hide_banner", "-loglevel", "error", ...args], { cwd: OUT, stdio: ["ignore", "inherit", "inherit"] });

const lines = JSON.parse(fs.readFileSync(path.join(__dirname, "narration.json"), "utf8"));
const cap = Object.fromEntries(lines.map((l) => [l.id, l]));
const dur = JSON.parse(fs.readFileSync(path.join(OUT, "durations.json"), "utf8"));
const rec = JSON.parse(fs.readFileSync(path.join(OUT, "recording.json"), "utf8"));
if (rec.failure) throw new Error("Recording failed: " + rec.failure);

// ---- 1. Demo clip from screencast frames (variable frame timing -> 30 fps) ----
const fr = rec.frames;
const t0 = fr[0].t;
let list = "";
for (let i = 0; i < fr.length; i++) {
  const next = i + 1 < fr.length ? fr[i + 1].t : rec.end;
  list += `file 'frames/${fr[i].file}'\nduration ${Math.max(0.001, next - fr[i].t).toFixed(3)}\n`;
}
list += `file 'frames/${fr[fr.length - 1].file}'\n`;
fs.writeFileSync(path.join(OUT, "frames.txt"), list);
const VF = "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=F6FBF9,fps=30,format=yuv420p";
ff(["-f", "concat", "-safe", "0", "-i", "frames.txt", "-vf", VF, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "demo.mp4"]);
const demoLen = rec.end - t0;

// ---- 2. Title card clips (length = narration + breathing room) ----
const cardLen = (id) => Math.max(4, (dur[id] || 3) + 1.2);
for (const id of ["c1", "c2", "c3", "c4", "c5"]) {
  ff(["-loop", "1", "-i", `cards/${id}.png`, "-t", cardLen(id).toFixed(2), "-vf", VF, "-c:v", "libx264", "-preset", "medium", "-crf", "18", `${id}.mp4`]);
}

// ---- 3. Timeline: problem -> solution -> live demo -> architecture -> impact -> end ----
const order = ["c1", "c2", "demo", "c3", "c4", "c5"];
const segLen = (s) => (s === "demo" ? demoLen : cardLen(s));
let at = 0;
const cues = []; // { id, start, end }
for (const s of order) {
  if (s === "demo") {
    for (const e of rec.events) {
      const start = at + (e.t - t0);
      cues.push({ id: e.id, start, end: start + (dur[e.id] || 2) + 0.5 });
    }
  } else {
    cues.push({ id: s, start: at + 0.4, end: at + segLen(s) - 0.2 });
  }
  at += segLen(s);
}
const total = at;
// Captions should not overlap each other.
cues.sort((a, b) => a.start - b.start);
for (let i = 0; i < cues.length - 1; i++) cues[i].end = Math.min(cues[i].end, cues[i + 1].start - 0.05);

fs.writeFileSync(path.join(OUT, "segments.txt"), order.map((s) => `file '${s === "demo" ? "demo" : s}.mp4'`).join("\n") + "\n");
ff(["-f", "concat", "-safe", "0", "-i", "segments.txt", "-c", "copy", "video.mp4"]);

// ---- 4. Captions (SRT) and a voiceover script with timings ----
const ts = (x) => {
  const ms = Math.round(x * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
};
fs.writeFileSync(path.join(OUT, "captions.srt"), cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${cap[c.id].cap}\n`).join("\n"));
fs.writeFileSync(path.join(OUT, "voiceover-script.txt"),
  "ThinkFirst demo - voiceover script (read each line when its time comes up)\n\n" +
  cues.map((c) => `[${ts(c.start).slice(3, 8)}]  ${cap[c.id].cap}`).join("\n") + "\n");

// ---- 5. Narration track from the TTS lines, placed at each cue ----
const inputs = [], filters = [];
cues.forEach((c, i) => {
  inputs.push("-i", `tts/${c.id}.wav`);
  const d = Math.round(c.start * 1000);
  filters.push(`[${i}:a]aresample=48000,adelay=${d}|${d}[a${i}]`);
});
filters.push(cues.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${cues.length}:normalize=0,apad,atrim=0:${total.toFixed(3)}[mix]`);
ff([...inputs, "-filter_complex", filters.join(";"), "-map", "[mix]", "-ac", "2", "narration.wav"]);

// ---- 6. Final MP4s (captions burned in) ----
const SUBS = "subtitles=captions.srt:force_style='FontName=Segoe UI,FontSize=15,Bold=1,PrimaryColour=&H00FFFFFF,BackColour=&H99302B12,BorderStyle=3,Outline=6,Shadow=0,MarginV=36'";
ff(["-i", "video.mp4", "-i", "narration.wav", "-vf", SUBS, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k",
    "-shortest", "-movflags", "+faststart", "CA26_She++_UNIMAS_Demo.mp4"]);
ff(["-i", "video.mp4", "-vf", SUBS, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-an", "-movflags", "+faststart",
    "CA26_She++_UNIMAS_Demo_captions-only.mp4"]);

const mb = (f) => (fs.statSync(path.join(OUT, f)).size / 1048576).toFixed(1) + " MB";
console.log(JSON.stringify({
  lengthSeconds: Math.round(total),
  demo: "CA26_She++_UNIMAS_Demo.mp4 " + mb("CA26_She++_UNIMAS_Demo.mp4"),
  captionsOnly: "CA26_She++_UNIMAS_Demo_captions-only.mp4 " + mb("CA26_She++_UNIMAS_Demo_captions-only.mp4"),
  cues: cues.length,
}, null, 2));
