// ThinkFirst demo video v2: a faster, social-friendly edit of the SAME live recording and the SAME ElevenLabs voice clips.
// Inputs (read only):  ../demo-video/out/demo.mp4 + recording.json (live app capture)
//                      ../demo-video/narration.json (caption text)
//                      ../voice-scripts/audio/NN_id.mp3 (Maya voice)
//                      music/*.mp3 (optional, royalty-free background track you add yourself)
// Output: final/CA26_She++_UNIMAS_Demo.mp4  (1920x1080, 30 fps, H.264/AAC)
// Usage: node build.js            full build
//        node build.js --cards    re-render the animated cards only, then build
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const HERE = __dirname;
const V1 = path.join(HERE, "..", "demo-video");
const AUDIO = path.join(HERE, "..", "voice-scripts", "audio");
const WORK = path.join(HERE, "work");
const FINAL = path.join(HERE, "final");
fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync(FINAL, { recursive: true });

const bin = (name) => {
  const tools = path.join(V1, "tools");
  for (const d of fs.readdirSync(tools)) { const p = path.join(tools, d, "bin", name); if (fs.existsSync(p)) return p; }
  throw new Error(name + " not found");
};
const FF = bin("ffmpeg.exe"), FP = bin("ffprobe.exe");
const ff = (args) => execFileSync(FF, ["-nostdin", "-y", "-hide_banner", "-loglevel", "error", ...args], { cwd: WORK, stdio: ["ignore", "inherit", "inherit"] });
const seconds = (f) => parseFloat(execFileSync(FP, ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", f]).toString());
const log = (...a) => { console.log(...a); fs.appendFileSync(path.join(HERE, "build.log"), a.join(" ") + "\n"); };
// One build at a time: a second copy started while one is running exits straight away.
const LOCK = path.join(HERE, ".build.lock");
try { fs.writeFileSync(LOCK, String(process.pid), { flag: "wx" }); }
catch { console.log("Another build is running (delete .build.lock if it is stale)."); process.exit(0); }
process.on("exit", () => { try { fs.unlinkSync(LOCK); } catch {} });
fs.writeFileSync(path.join(HERE, "build.log"), "");

const FPS = 30, W = 1920, H = 1080;
const lines = JSON.parse(fs.readFileSync(path.join(V1, "narration.json"), "utf8"));
const LINE = Object.fromEntries(lines.map((l) => [l.id, l]));
const ORDER = ["c1", "c2", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "c3", "c4", "c5"];
const clip = {};
ORDER.forEach((id, i) => {
  const f = path.join(AUDIO, String(i + 1).padStart(2, "0") + "_" + id + ".mp3");
  if (!fs.existsSync(f)) throw new Error("Missing voice clip " + f);
  clip[id] = { file: f, len: seconds(f) };
});

// ---------------- 1. Animated cards (rendered frame by frame) ----------------
const VOICE_IN = 0.15;                       // voice starts this long after a card appears
const CARD_LEN = { c1: clip.c1.len + 0.7, c2: clip.c2.len + 0.6, c3: clip.c3.len + 0.6, c4: clip.c4.len + 0.6, c5: Math.max(9, clip.c5.len + 2.2) };

async function renderCards(ids) {
  const puppeteer = require(path.join(V1, "node_modules", "puppeteer-core"));
  const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const browser = await puppeteer.launch({ executablePath: EDGE, headless: "new", defaultViewport: { width: W, height: H, deviceScaleFactor: 1 } });
  try {
    const page = await browser.newPage();
    await page.goto("file:///" + path.join(HERE, "cards.html").replace(/\\/g, "/"), { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    for (const id of ids) {
      const dir = path.join(WORK, "cards", id);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      await page.evaluate((i) => window.show(i), id);
      const n = Math.round(CARD_LEN[id] * FPS);
      for (let f = 0; f < n; f++) {
        await page.evaluate((t) => window.seek(t), f / FPS);
        await page.screenshot({ path: path.join(dir, String(f).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 92, optimizeForSpeed: true });
      }
      log("card", id, n, "frames");
    }
  } finally { await browser.close(); }
}

// ---------------- 2. Live demo: punch-in zoom, pans, jump cuts ----------------
// Crop window 1280x720 (1.5x zoom) over the 1920x1080 capture. x=320 keeps the app column centred.
// y0 -> y1 is a slow pan across the segment. Picked from the captured frames.
const CROP = { e1: [40, 60], e2: [200, 200], e3: [150, 300], e4: [200, 200], e5: [340, 340], e6: [180, 180], e7: [300, 300], e8: [40, 200], e9: [280, 280] };
const STEP = { e1: "STEP 1 · THINK", e2: "STEP 1 · THINK", e3: "STEP 1 · THINK", e4: "STEP 2 · DRAFT", e5: "STEP 3 · COACH", e6: "STEP 3 · COACH", e7: "STEP 3 · COACH", e8: "STEP 4 · STRESS TEST", e9: "STEP 4 · STRESS TEST" };
const FAST = 6;                              // fast-forward speed for waits (Bedrock calls, finished typing)

function demoPlan() {
  const rec = JSON.parse(fs.readFileSync(path.join(V1, "out", "recording.json"), "utf8"));
  const t0 = rec.frames[0].t, end = rec.end - t0;
  const ev = rec.events.map((e) => ({ id: e.id, t: e.t - t0 }));
  return ev.map((e, i) => {
    const a = i === 0 ? 0 : e.t - 0.1;
    const b = i + 1 < ev.length ? ev[i + 1].t - 0.1 : end;
    const keep = Math.min(b, e.t + clip[e.id].len + 0.45);   // real-time part: the voice line plus a breath
    const rest = b - keep;
    const fast = rest > 0.6;                                   // short leftovers stay real-time
    return { id: e.id, a, keep: fast ? keep : b, b, fast, voiceAt: e.t - a, out: (fast ? keep - a + rest / FAST : b - a) };
  });
}

function buildDemo(plan) {
  const parts = [];
  plan.forEach((s, i) => {
    const [y0, y1] = CROP[s.id];
    const segLen = s.out;
    // pan y over this segment's OUTPUT time
    const yExpr = `${y0}+(${y1 - y0})*min(1,t/${segLen.toFixed(3)})`;
    const crop = `crop=1280:720:320:'${yExpr}',scale=${W}:${H}:flags=lanczos,fps=${FPS},format=yuv420p`;
    let fc;
    if (s.fast) {
      fc = `[0:v]trim=${s.a.toFixed(3)}:${s.keep.toFixed(3)},setpts=PTS-STARTPTS[p1];` +
           `[0:v]trim=${s.keep.toFixed(3)}:${s.b.toFixed(3)},setpts=(PTS-STARTPTS)/${FAST}[p2];` +
           `[p1][p2]concat=n=2:v=1:a=0,setpts=PTS-STARTPTS,${crop}[v]`;
    } else {
      fc = `[0:v]trim=${s.a.toFixed(3)}:${s.b.toFixed(3)},setpts=PTS-STARTPTS,${crop}[v]`;
    }
    const name = `seg_${String(i).padStart(2, "0")}_${s.id}.mp4`;
    ff(["-i", path.join(V1, "out", "demo.mp4"), "-filter_complex", fc, "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", String(FPS), name]);
    s.file = name;
    s.out = seconds(path.join(WORK, name));
    parts.push(s);
  });
  return parts;
}

// ---------------- 3. Captions (ASS): big 2-5 word chunks, keywords highlighted ----------------
const KEY = /^(AI|thinking|think|Bedrock|never|won't|doesn't|own|Stress|Test|Socratic|coach|1|6|10|20|three|one|Malaysia|logged)\W*$/i;
function chunks(text) {
  const words = text.split(/\s+/).filter(Boolean), out = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    const len = cur.join(" ").length;
    if ((/[.,:;?!]$/.test(w) && cur.length >= 2) || cur.length >= 5 || len > 26) { out.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) { if (out.length && cur.length === 1) out[out.length - 1] += " " + cur[0]; else out.push(cur.join(" ")); }
  return out;
}
const esc = (s) => s.replace(/[{}\\]/g, "");
const hl = (chunk) => chunk.split(" ").map((w) => (KEY.test(w) ? `{\\c&H005AD9FF&}${esc(w)}{\\c&H00FFFFFF&}` : esc(w))).join(" ");
const assTime = (x) => { const cs = Math.round(x * 100); const h = Math.floor(cs / 360000), m = Math.floor(cs / 6000) % 60, s = Math.floor(cs / 100) % 60; return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`; };

function writeAss(cues, overlays, total) {
  const ev = [];
  for (const c of cues) {
    const parts = chunks(LINE[c.id].cap);
    const weights = parts.map((p) => p.replace(/[^\w]/g, "").length + 3);
    const sum = weights.reduce((a, b) => a + b, 0);
    let t = c.start;
    parts.forEach((p, i) => {
      const d = (c.len * weights[i]) / sum;
      const endT = i === parts.length - 1 ? Math.min(c.start + c.len + 0.35, c.hardEnd) : t + d;
      ev.push(`Dialogue: 1,${assTime(t)},${assTime(endT)},Cap,,0,0,0,,{\\fscx80\\fscy80\\t(0,90,\\fscx100\\fscy100)}${hl(p)}`);
      t += d;
    });
  }
  for (const o of overlays) ev.push(`Dialogue: 0,${assTime(o.start)},${assTime(o.end)},${o.style},,0,0,0,,${o.text}`);
  const head = `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Segoe UI,70,&H00FFFFFF,&H00FFFFFF,&H003A3012,&H003A3012,1,0,0,0,100,100,1,0,3,16,0,2,120,120,64,1
Style: Step,Segoe UI,40,&H00FFFFFF,&H00FFFFFF,&H00942B2B,&H00942B2B,1,0,0,0,100,100,1,0,3,14,0,7,48,48,40,1
Style: Live,Segoe UI,34,&H00FFFFFF,&H00FFFFFF,&H003A3012,&H003A3012,1,0,0,0,100,100,1,0,3,12,0,9,48,48,42,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  fs.writeFileSync(path.join(WORK, "captions.ass"), head + ev.join("\n") + "\n");
  // Plain SRT too (upload it as a caption track on YouTube/LinkedIn if you want).
  let n = 0;
  const srtT = (x) => assTime(x).replace(".", ",").replace(/^(\d):/, "0$1:") + "0";
  fs.writeFileSync(path.join(FINAL, "captions.srt"), cues.map((c) => `${++n}\n${srtT(c.start)} --> ${srtT(Math.min(c.start + c.len + 0.35, c.hardEnd))}\n${LINE[c.id].cap}\n`).join("\n"));
}

// ---------------- main ----------------
(async () => {
  // --cards re-renders all cards; --card=c3 re-renders just one.
  const one = (process.argv.find((a) => a.startsWith("--card=")) || "").slice(7);
  if (one) await renderCards(one.split(","));
  else if (process.argv.includes("--cards") || !fs.existsSync(path.join(WORK, "cards", "c5"))) await renderCards(Object.keys(CARD_LEN));

  for (const id of Object.keys(CARD_LEN)) {
    ff(["-framerate", String(FPS), "-i", path.join("cards", id, "%05d.jpg"), "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS), `card_${id}.mp4`]);
  }
  const demo = buildDemo(demoPlan());

  // Timeline: problem -> solution -> live demo (4 steps) -> architecture -> impact -> end card (impact number on screen).
  const timeline = [
    { id: "c1", file: "card_c1.mp4" }, { id: "c2", file: "card_c2.mp4" },
    ...demo.map((s) => ({ id: s.id, file: s.file, voiceAt: s.voiceAt, demo: true })),
    { id: "c3", file: "card_c3.mp4" }, { id: "c4", file: "card_c4.mp4" }, { id: "c5", file: "card_c5.mp4" },
  ];
  let at = 0;
  const cues = [], overlays = [];
  for (const s of timeline) {
    s.len = seconds(path.join(WORK, s.file));
    s.start = at;
    cues.push({ id: s.id, start: at + (s.demo ? s.voiceAt : VOICE_IN), len: clip[s.id].len, hardEnd: at + s.len });
    if (s.demo) overlays.push({ style: "Step", text: STEP[s.id], start: at, end: at + s.len });
    at += s.len;
  }
  const total = at;
  const demoStart = timeline.find((s) => s.demo).start, demoEnd = demo.reduce((m, s) => Math.max(m, timeline.find((x) => x.id === s.id).start + s.out), 0);
  overlays.push({ style: "Live", text: "{\\c&H004A4AE0&}●{\\c&H00FFFFFF&} LIVE APP · Amazon Bedrock", start: demoStart, end: demoEnd });
  for (let i = 0; i < cues.length - 1; i++) cues[i].hardEnd = Math.min(cues[i].hardEnd, cues[i + 1].start - 0.05);
  writeAss(cues, overlays, total);

  fs.writeFileSync(path.join(WORK, "segments.txt"), timeline.map((s) => `file '${s.file}'`).join("\n") + "\n");
  ff(["-f", "concat", "-safe", "0", "-i", "segments.txt", "-c", "copy", "video.mp4"]);

  // Voice: each clip at its cue. Optional music under it, ducked while Maya speaks.
  const inputs = [], fl = [];
  cues.forEach((c, i) => {
    inputs.push("-i", clip[c.id].file);
    const d = Math.round(c.start * 1000);
    fl.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${d}|${d}[a${i}]`);
  });
  fl.push(cues.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${cues.length}:normalize=0,apad,atrim=0:${total.toFixed(3)}[voice]`);
  const musicDir = path.join(HERE, "music");
  const music = fs.existsSync(musicDir) ? fs.readdirSync(musicDir).find((f) => /\.(mp3|wav|m4a)$/i.test(f)) : null;
  let outA = "[voice]";
  if (music) {
    inputs.push("-stream_loop", "-1", "-i", path.join(musicDir, music));
    const m = cues.length + 1;
    fl.push(`[voice]asplit=2[vo][vk]`);
    fl.push(`[${m}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.22,atrim=0:${total.toFixed(3)},afade=t=in:d=1,afade=t=out:st=${(total - 2.5).toFixed(2)}:d=2.5[mu]`);
    fl.push(`[mu][vk]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[duck]`);
    fl.push(`[vo][duck]amix=inputs=2:normalize=0[vm]`);
    outA = "[vm]";
  }
  fl.push(`${outA}loudnorm=I=-14:TP=-1.5:LRA=11[aout]`);

  // Progress bar along the bottom edge (overlay x is evaluated every frame).
  const PROGRESS = `color=c=0xFFB347:s=${W}x10:r=${FPS}[pb];[0:v]ass=captions.ass,drawbox=x=0:y=ih-10:w=iw:h=10:color=0x12303A@0.25:t=fill[cv];` +
                   `[cv][pb]overlay=x='-W+W*t/${total.toFixed(3)}':y=H-10:shortest=1[vout]`;
  const out = path.join(FINAL, "CA26_She++_UNIMAS_Demo.mp4");
  ff(["-i", "video.mp4", ...inputs, "-filter_complex", PROGRESS + ";" + fl.join(";"),
      "-map", "[vout]", "-map", "[aout]", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", total.toFixed(3), out]);

  // Preview stills so the edit can be checked without playing the video.
  const prev = path.join(HERE, "preview");
  fs.rmSync(prev, { recursive: true, force: true });
  fs.mkdirSync(prev);
  for (const s of timeline) {
    const t = s.start + Math.min(s.len - 0.1, s.demo ? s.voiceAt + 1.5 : Math.max(1.5, s.len - 1));
    execFileSync(FF, ["-nostdin", "-y", "-loglevel", "error", "-ss", t.toFixed(2), "-i", out, "-frames:v", "1", "-vf", "scale=960:-1", path.join(prev, `${s.start.toFixed(1).padStart(5, "0")}_${s.id}.jpg`)]);
  }
  execFileSync(FF, ["-nostdin", "-y", "-loglevel", "error", "-ss", "0.3", "-i", out, "-frames:v", "1", "-vf", "scale=960:-1", path.join(prev, "000.0_first-frame.jpg")]);
  execFileSync(FF, ["-nostdin", "-y", "-loglevel", "error", "-sseof", "-0.2", "-i", out, "-frames:v", "1", "-vf", "scale=960:-1", path.join(prev, "999_last-frame.jpg")]);

  const report = {
    output: out, seconds: +seconds(out).toFixed(1), sizeMB: +(fs.statSync(out).size / 1048576).toFixed(1), music: music || "none",
    timeline: timeline.map((s) => ({ id: s.id, start: +s.start.toFixed(2), len: +s.len.toFixed(2) })),
    voice: cues.map((c) => ({ id: c.id, start: +c.start.toFixed(2), len: +c.len.toFixed(2), room: +(c.hardEnd - c.start).toFixed(2), fits: c.len <= c.hardEnd - c.start + 0.05 })),
  };
  fs.writeFileSync(path.join(FINAL, "report.json"), JSON.stringify(report, null, 2));
  log("DONE", report.seconds + "s", report.sizeMB + "MB", "allFit=" + report.voice.every((v) => v.fits));
})().catch((e) => { log("FAILED", (e && e.stack) || e); process.exit(1); });
