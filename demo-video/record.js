// Records the LIVE ThinkFirst app (and renders the title cards) for the demo video.
// Needs out/tts/*.wav first (tts.ps1). Writes out/cards/*.png, out/frames/*.jpg, out/recording.json.
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const URL = "https://d1dpg39tlb7ks8.cloudfront.net/";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = path.join(__dirname, "out");
const W = 1920, H = 1080;

// Example draft written for the demo (not a real student's work).
const DRAFT =
  "Banning AI writing tools at Malaysian universities will not work, because students can already use them on their phones " +
  "and detectors often flag honest work. A better approach is to teach students to question AI output: lecturers could ask " +
  "students to submit their own outline and explain one counterargument in class. That keeps the thinking with the student.";

// WAV length in seconds (reads the header written by Windows TTS).
function wavSeconds(file) {
  const b = fs.readFileSync(file);
  const byteRate = b.readUInt32LE(28);
  let i = 12;
  while (i < b.length - 8) {
    const id = b.toString("ascii", i, i + 4), size = b.readUInt32LE(i + 4);
    if (id === "data") return size / byteRate;
    i += 8 + size;
  }
  return (b.length - 44) / byteRate;
}
const dur = {};
for (const f of fs.readdirSync(path.join(OUT, "tts"))) dur[f.replace(".wav", "")] = wavSeconds(path.join(OUT, "tts", f));
fs.writeFileSync(path.join(OUT, "durations.json"), JSON.stringify(dur, null, 2));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const visible = (page, sel, timeout = 60000) =>
  page.waitForFunction((s) => { const e = document.querySelector(s); return e && !e.hidden && e.offsetParent !== null; }, { timeout }, sel);

(async () => {
  const browser = await puppeteer.launch({ executablePath: EDGE, headless: "new", defaultViewport: { width: W, height: H, deviceScaleFactor: 1 } });
  const result = { url: URL, events: [], frames: [] };
  try {
    // ---- Title cards ----
    fs.mkdirSync(path.join(OUT, "cards"), { recursive: true });
    const cp = await browser.newPage();
    for (const id of ["c1", "c2", "c3", "c4", "c5"]) {
      await cp.goto("file:///" + path.join(__dirname, "cards.html").replace(/\\/g, "/") + "#" + id, { waitUntil: "networkidle0" });
      await cp.evaluate((i) => { document.querySelectorAll(".card").forEach((c) => c.classList.toggle("on", c.id === i)); }, id);
      await sleep(300);
      await cp.screenshot({ path: path.join(OUT, "cards", id + ".png") });
    }
    await cp.close();

    // ---- Live demo recording ----
    const framesDir = path.join(OUT, "frames");
    fs.rmSync(framesDir, { recursive: true, force: true });
    fs.mkdirSync(framesDir, { recursive: true });
    const page = await browser.newPage();
    page.on("dialog", (d) => d.accept());
    // Calm, predictable motion for the recording.
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
    const cdp = await page.target().createCDPSession();
    let n = 0;
    cdp.on("Page.screencastFrame", async (f) => {
      const name = String(++n).padStart(5, "0") + ".jpg";
      fs.writeFileSync(path.join(framesDir, name), Buffer.from(f.data, "base64"));
      result.frames.push({ file: name, t: f.metadata.timestamp });
      try { await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }); } catch {}
    });

    const mark = (id) => result.events.push({ id, t: Date.now() / 1000 });
    // Hold the screen while the narration line plays (+ a short breath).
    const hold = async (id, extra = 0.7) => {
      const e = result.events.find((x) => x.id === id);
      const left = e.t + (dur[id] || 2) + extra - Date.now() / 1000;
      if (left > 0) await sleep(left * 1000);
    };

    await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
    await sleep(600);
    mark("e1"); await hold("e1");

    await page.click("#start-thinking"); await sleep(900);
    await page.click("#btn-example"); await sleep(300);
    mark("e2"); await hold("e2");

    await page.click("#btn-scaffold");
    await visible(page, "#view-scaffold");
    await sleep(500);
    mark("e3"); await hold("e3", 1.5);

    await page.click("#to-draft"); await sleep(400);
    mark("e4");
    await page.type("#draft", DRAFT, { delay: 18 });
    await hold("e4", 1.0);

    await page.click("#to-coach"); await sleep(400);
    mark("e5");
    await page.type("#msg", "Is my main claim clear enough?", { delay: 45 });
    await hold("e5", 0.2);
    await page.click("#btn-send");
    await page.waitForFunction(() => document.querySelectorAll("#messages li.msg.coach:not(.typing)").length >= 2, { timeout: 60000 });
    await sleep(500);
    mark("e6"); await hold("e6", 1.5);

    // Ask it to ghostwrite -> it should refuse and turn it into a question.
    await page.evaluate(() => { const b = [...document.querySelectorAll(".chip-btn")].find((x) => /write it for me/i.test(x.textContent)); if (b) b.click(); else { document.querySelector("#msg").value = "Can you write it for me?"; document.querySelector("#btn-send").click(); } });
    await page.waitForFunction(() => document.querySelectorAll("#messages li.msg.coach:not(.typing)").length >= 3, { timeout: 60000 });
    await sleep(500);
    mark("e7"); await hold("e7", 1.5);

    await page.click("#btn-stress");
    await page.waitForFunction(() => !document.querySelector("#stress-result").hidden || document.querySelector("#err-stress").textContent.trim(), { timeout: 60000 });
    await sleep(800);
    mark("e8"); await hold("e8", 1.5);

    await page.evaluate(() => document.querySelector(".summary-row").scrollIntoView({ block: "center", behavior: "smooth" }));
    await sleep(900);
    mark("e9"); await hold("e9", 1.2);

    await cdp.send("Page.stopScreencast");
    await sleep(300);
    result.end = Date.now() / 1000;
    result.score = await page.$eval("#score-value", (e) => e.textContent.trim()).catch(() => "");
    result.coachReplies = await page.$$eval("#messages li.msg.coach:not(.typing) .bubble", (els) => els.map((e) => e.textContent.trim()));
  } catch (e) {
    result.failure = String((e && e.message) || e);
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(OUT, "recording.json"), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ frames: result.frames.length, events: result.events.map((e) => e.id), score: result.score, failure: result.failure }, null, 2));
})();
