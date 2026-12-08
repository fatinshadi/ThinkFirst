// LinkedIn video (4:5, 1080x1350, ~35 s): hook -> PartyRock vs live app side by side (4 steps) -> live clip -> impact -> upgrade -> learnings -> end.
// Also writes a still image version for the post.
// Inputs: social-post/partyrock/think.*, draft.*, coach.*, stress.*   (your PartyRock screenshots)
//         ../pitch-deck/assets/step1-scaffold.png ... step4-stress.png (live app)
//         ../demo-video/out/demo.mp4 + recording.json (live recording)
//         social-post/music/* (optional royalty-free track)
// Outputs: final/ThinkFirst_LinkedIn.mp4, final/ThinkFirst_PartyRock_vs_Bedrock.png. Log: build-reel.log
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const HERE = __dirname, V1 = path.join(HERE, "..", "demo-video"), WORK = path.join(HERE, "work"), FINAL = path.join(HERE, "final");
const LOG = path.join(HERE, "build-reel.log");
fs.writeFileSync(LOG, "");
const log = (s) => fs.appendFileSync(LOG, s + "\n");
fs.mkdirSync(WORK, { recursive: true }); fs.mkdirSync(FINAL, { recursive: true });
const bin = (n) => { for (const d of fs.readdirSync(path.join(V1, "tools"))) { const p = path.join(V1, "tools", d, "bin", n); if (fs.existsSync(p)) return p; } };
const FF = bin("ffmpeg.exe");
const ff = (a) => execFileSync(FF, ["-nostdin", "-y", "-hide_banner", "-loglevel", "error", ...a], { cwd: WORK, stdio: ["ignore", "pipe", "pipe"] });

const PR = path.join(HERE, "partyrock");
// Your saved PartyRock screenshots (the filled-in ones).
const PR_FILES = { think: "test 2 thinking.jpg", draft: "test bad draft.jpg", coach: "test coach wont generate.jpg", stress: "output thinking stress.jpg" };
const prFile = (k) => { const p = path.join(PR, PR_FILES[k]); return fs.existsSync(p) ? p : null; };
const uri = (p) => `data:image/${/\.png$/i.test(p) ? "png" : "jpeg"};base64,` + fs.readFileSync(p).toString("base64");
const ASSETS = path.join(HERE, "..", "pitch-deck", "assets");
const PAIRS = [
  { k: "think", n: "1", t: "Think", a: "step1-scaffold.png" },
  { k: "draft", n: "2", t: "Draft", a: "step2-draft.png" },
  { k: "coach", n: "3", t: "Coach", a: "step3-coach.png" },
  { k: "stress", n: "4", t: "Stress Test", a: "step4-stress.png" },
];

(async () => {
  const missing = PAIRS.filter((p) => !prFile(p.k)).map((p) => p.k);
  if (missing.length) throw new Error("Missing PartyRock screenshots in social-post/partyrock/: " + missing.join(", "));

  // ---- 1. Render slides (static PNGs) ----
  const puppeteer = require(path.join(V1, "node_modules", "puppeteer-core"));
  const browser = await puppeteer.launch({ executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", headless: "new", defaultViewport: { width: 1080, height: 1350 } });
  const page = await browser.newPage();
  await page.goto("file:///" + path.join(HERE, "reel.html").replace(/\\/g, "/"), { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  const shot = async (id, file, pair, clear) => { await page.evaluate((i, p) => window.show(i, p), id, pair || null); await new Promise((r) => setTimeout(r, 150)); await page.screenshot({ path: path.join(WORK, file), omitBackground: !!clear }); };
  for (const id of ["hook", "impact", "upgrade", "learn", "end"]) await shot(id, id + ".png");
  for (const p of PAIRS) await shot("pair", `pair_${p.k}.png`, { n: p.n, t: p.t, b: uri(prFile(p.k)), a: uri(path.join(ASSETS, p.a)) });
  await shot("clipTop", "ov_top.png", null, true);
  await shot("clipBot", "ov_bot.png", null, true);
  await browser.close();
  log("slides ok");

  // ---- 2. Timing: each segment fits its voice clip (voice/NN_id.mp3 from ElevenLabs), or a default length ----
  const FPS = 30;
  const FP = bin("ffprobe.exe");
  const dur = (f) => parseFloat(execFileSync(FP, ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", f]).toString());
  const LINES = JSON.parse(fs.readFileSync(path.join(HERE, "voice-lines.json"), "utf8"));
  const VDIR = path.join(HERE, "voice");
  // One-take option: voice/full.mp3 is cut into the 10 lines at its 9 longest pauses.
  const full = fs.existsSync(VDIR) && fs.readdirSync(VDIR).find((f) => /^full\.(mp3|wav|m4a)$/i.test(f));
  if (full) {
    const src = path.join(VDIR, full), flen = dur(src);
    // silencedetect reports on stderr.
    const r = require("child_process").spawnSync(FF, ["-nostdin", "-hide_banner", "-i", src, "-af", "silencedetect=noise=-35dB:d=0.35", "-f", "null", "-"], { encoding: "utf8" });
    const sil = [...(r.stderr || "").matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => ({ s: +m[1], e: +m[2], d: +m[2] - +m[1] }))
      .filter((x) => x.s > 0.5 && x.e < flen - 0.3);
    const need = LINES.length - 1;
    if (sil.length < need) throw new Error(`voice/full: found only ${sil.length} pauses, need ${need}. Add a longer pause between lines.`);
    // Pauses inside a line can be as long as pauses between lines, so match each line boundary to the pause
    // nearest where it should fall (estimated from the text length of the lines before it).
    const chars = LINES.map((l) => l.say.length), totalChars = chars.reduce((a, b) => a + b, 0);
    const cuts = [];
    let prev = 0;
    for (let i = 0; i < need; i++) {
      const left = chars.slice(i).reduce((a, b) => a + b, 0);
      const want = prev + (flen - prev) * chars[i] / left;   // re-estimated from the previous cut
      const score = (x) => Math.abs((x.s + x.e) / 2 - want) - 2.5 * x.d;
      const best = sil.filter((x) => (x.s + x.e) / 2 > prev + 1).sort((a, b) => score(a) - score(b))[0];
      if (!best) throw new Error("voice/full: could not find a pause for line " + (i + 2));
      prev = (best.s + best.e) / 2;
      cuts.push(prev);
    }
    log("cuts " + cuts.map((c) => c.toFixed(2)).join(" "));
    const bounds = [0, ...cuts, flen];
    LINES.forEach((l, i) => ff(["-ss", bounds[i].toFixed(3), "-to", bounds[i + 1].toFixed(3), "-i", src,
      "-af", "silenceremove=start_periods=1:start_threshold=-40dB,areverse,silenceremove=start_periods=1:start_threshold=-40dB,areverse", path.join(VDIR, l.id + ".wav")]));
    log("split voice/full into " + LINES.length + " lines");
  }
  const voiceFile = (id) => { for (const e of [".mp3", ".wav", ".m4a"]) { const p = path.join(VDIR, id + e); if (fs.existsSync(p)) return p; } return null; };
  const BASE = { hook: 3.2, think: 3.4, draft: 3.4, coach: 3.4, stress: 3.4, clip: 6, impact: 3.6, upgrade: 4.0, learn: 3.8, end: 4.5 };
  const LEAD = 0.25, TAIL = 0.55;          // voice starts 0.25 s into a shot; 0.55 s breath after it
  const segs = LINES.map((l) => {
    const v = voiceFile(l.id), vl = v ? dur(v) : 0;
    return { ...l, voice: v, vlen: vl, len: +Math.max(BASE[l.seg], vl ? LEAD + vl + TAIL : 0).toFixed(2) };
  });
  const voiced = segs.filter((s) => s.voice).length;
  log(`voice clips found: ${voiced}/${segs.length}`);

  // ---- 3. Video segments: slides with a slow push-in, plus the real live-app clip ----
  const still = (png, secs, out) => ff(["-loop", "1", "-framerate", String(FPS), "-t", String(secs), "-i", png,
    "-vf", "scale=1080:1350,format=yuv420p",   // static shot, no zoom "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-r", String(FPS), out]);
  const rec = JSON.parse(fs.readFileSync(path.join(V1, "out", "recording.json"), "utf8"));
  const t0 = rec.frames[0].t, e7 = rec.events.find((e) => e.id === "e7").t - t0;
  for (const s of segs) {
    s.file = s.seg + ".mp4";
    if (s.seg === "clip") {
      const half = (s.len / 2).toFixed(2);
      ff(["-ss", String(Math.max(0, e7 - 3.2)), "-t", String(s.len), "-i", path.join(V1, "out", "demo.mp4"), "-i", "ov_top.png", "-i", "ov_bot.png",
        "-filter_complex", `[0:v]crop=864:1080:528:0,scale=1080:1350,setpts=PTS-STARTPTS[b];[b][1:v]overlay=0:0:enable='lt(t,${half})'[c];[c][2:v]overlay=0:0:enable='gte(t,${half})',format=yuv420p[v]`,
        "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-r", String(FPS), s.file]);
    } else {
      still(s.seg === "think" || s.seg === "draft" || s.seg === "coach" || s.seg === "stress" ? `pair_${s.seg}.png` : `${s.seg}.png`, s.len, s.file);
    }
  }
  fs.writeFileSync(path.join(WORK, "reel.txt"), segs.map((s) => `file '${s.file}'`).join("\n") + "\n");
  ff(["-f", "concat", "-safe", "0", "-i", "reel.txt", "-c", "copy", "reel_v.mp4"]);
  let at = 0;
  for (const s of segs) { s.start = at; at += s.len; }
  const total = at;
  log("segments ok " + total.toFixed(1) + "s");

  // ---- 4. Captions (only when there is voice): 2-5 word chunks, keywords in yellow ----
  const CAP = (t) => t.replace(/She plus plus/g, "She++").replace(/one out of ten/g, "1/10").replace(/scored six/g, "scored 6/10");
  const KEY = /^(AI|essay|PartyRock|Bedrock|Amazon|Claude|Think|Draft|Stress|Test|Socratic|coach|question|1\/10|6\/10|keys|ThinkFirst|ship|UNIMAS)\W*$/i;
  const chunks = (text) => { const w = text.split(/\s+/), out = []; let cur = [];
    for (const x of w) { cur.push(x); if ((/[.,:;?!]$/.test(x) && cur.length >= 2) || cur.length >= 4 || cur.join(" ").length > 22) { out.push(cur.join(" ")); cur = []; } }
    if (cur.length) { if (out.length && cur.length === 1) out[out.length - 1] += " " + cur[0]; else out.push(cur.join(" ")); } return out; };
  const ts = (x) => { const cs = Math.round(x * 100); return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, "0")}:${String(Math.floor(cs / 100) % 60).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`; };
  const ev = [];
  for (const s of segs.filter((x) => x.voice)) {
    const parts = chunks(CAP(s.say)), wts = parts.map((p) => p.replace(/\W/g, "").length + 3), sum = wts.reduce((a, b) => a + b, 0);
    let t = s.start + LEAD;
    parts.forEach((p, i) => { const d = (s.vlen * wts[i]) / sum; const e = i === parts.length - 1 ? s.start + s.len - 0.05 : t + d;
      ev.push(`Dialogue: 0,${ts(t)},${ts(e)},Cap,,0,0,0,,{\\fscx85\\fscy85\\t(0,80,\\fscx100\\fscy100)}` + p.split(" ").map((w) => KEY.test(w) ? `{\\c&H005AD9FF&}${w}{\\c&H00FFFFFF&}` : w).join(" ")); t += d; });
  }
  fs.writeFileSync(path.join(WORK, "reel.ass"), `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1350
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Segoe UI,66,&H00FFFFFF,&H00FFFFFF,&H003A3012,&H003A3012,1,0,0,0,100,100,0,0,3,18,0,2,70,70,80,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${ev.join("\n")}
`);

  // ---- 5. Audio: voice clips at each shot (+ optional music, ducked under the voice) ----
  const mdir = path.join(HERE, "music");
  const music = fs.existsSync(mdir) && fs.readdirSync(mdir).find((f) => /\.(mp3|wav|m4a)$/i.test(f));
  const inputs = ["-i", "reel_v.mp4"], fl = [];
  let n = 1;
  const vl = [];
  for (const s of segs.filter((x) => x.voice)) { inputs.push("-i", s.voice); const d = Math.round((s.start + LEAD) * 1000);
    fl.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${d}|${d}[v${n}]`); vl.push(`[v${n}]`); n++; }
  if (vl.length) fl.push(`${vl.join("")}amix=inputs=${vl.length}:normalize=0,apad,atrim=0:${total.toFixed(3)}[voice]`);
  else { inputs.push("-f", "lavfi", "-t", total.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo"); fl.push(`[${n}:a]anull[voice]`); n++; }
  let A = "[voice]";
  if (music) {
    inputs.push("-stream_loop", "-1", "-i", path.join(mdir, music));
    fl.push(`[voice]asplit=2[vo][vk]`, `[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${vl.length ? 0.25 : 0.5},atrim=0:${total.toFixed(3)},afade=t=in:d=0.8,afade=t=out:st=${(total - 1.5).toFixed(2)}:d=1.5[mu]`,
      vl.length ? `[mu][vk]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[du]` : `[mu]anull[du]`, `[vo][du]amix=inputs=2:normalize=0[vm]`);
    A = "[vm]";
  }
  fl.push(`${A}atrim=0:${total.toFixed(3)},loudnorm=I=-14:TP=-1.5:LRA=11[a]`);
  // Audio on its own first (input 0 is the video, unused here), then mux with the captioned video.
  ff([...inputs, "-filter_complex", fl.join(";"), "-map", "[a]", "-t", total.toFixed(3), "-ar", "48000", "-ac", "2", "mix.wav"]);
  log("audio ok");
  const out = path.join(FINAL, "ThinkFirst_LinkedIn.mp4");
  const vf = ev.length ? ["-vf", "ass=reel.ass"] : [];
  ff(["-i", "reel_v.mp4", "-i", "mix.wav", ...vf, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]);

  fs.copyFileSync(path.join(WORK, "pair_stress.png"), path.join(FINAL, "ThinkFirst_PartyRock_vs_Bedrock.png"));
  for (const f of fs.readdirSync(WORK).filter((f) => f.startsWith("prev_"))) fs.unlinkSync(path.join(WORK, f));
  for (const s of segs) ff(["-ss", (s.start + Math.min(s.len - 0.2, 1.6)).toFixed(2), "-i", out, "-frames:v", "1", "-vf", "scale=432:-1", `prev_${s.id}.jpg`]);
  fs.writeFileSync(path.join(FINAL, "reel-report.json"), JSON.stringify({ seconds: +total.toFixed(1), sizeMB: +(fs.statSync(out).size / 1048576).toFixed(1), voiced, music: music || "none",
    shots: segs.map((s) => ({ id: s.id, start: +s.start.toFixed(2), len: s.len, voice: s.vlen ? +s.vlen.toFixed(2) : null })) }, null, 2));
  log(`DONE ${total.toFixed(1)}s ${(fs.statSync(out).size / 1048576).toFixed(1)}MB voice=${voiced}/${segs.length} music=${music || "none"}`);
})().catch((e) => log("FAILED " + ((e && e.stderr && e.stderr.toString()) || (e && e.message) || e)));
