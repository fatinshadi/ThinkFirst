// Drives the LIVE ThinkFirst app in headless Edge to take deck screenshots and run the weak-argument test.
// Run: node capture.js   (writes PNGs to assets/ and results to assets/capture-results.json)
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const URL = "https://d1dpg39tlb7ks8.cloudfront.net/";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const out = (f) => path.join(__dirname, "assets", f);

// Demo draft written for the screenshots (not a real student's work).
const GOOD_DRAFT =
  "Banning AI writing tools at Malaysian universities will not work, because students can already use them on their phones " +
  "and detectors often flag honest work. A better approach is to teach students to question AI output: lecturers could ask " +
  "students to submit their own outline and explain one counterargument in class. That keeps the thinking with the student.";
const WEAK_DRAFT =
  "AI writing tools should be banned because they are bad. They are bad because they should not be allowed. " +
  "Everyone knows this is true, so universities must ban them now.";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const visible = (page, sel, timeout = 45000) =>
  page.waitForFunction((s) => { const e = document.querySelector(s); return e && !e.hidden && e.offsetParent !== null; }, { timeout }, sel);

async function startSession(page) {
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });
  await page.click("#btn-example");
  await page.click("#btn-scaffold");
  await visible(page, "#view-scaffold");
}

async function runStress(page) {
  await page.click("#btn-stress");
  await page.waitForFunction(
    () => !document.querySelector("#stress-result").hidden || document.querySelector("#err-stress").textContent.trim() ||
          !document.querySelector("#stress-raw").hidden,
    { timeout: 60000 }
  );
  await sleep(800);
  return page.evaluate(() => ({
    score: document.querySelector("#score-value").textContent.trim(),
    verdict: document.querySelector("#ring-level").textContent.trim(),
    reason: document.querySelector("#score-reason").textContent.trim(),
    steelman: document.querySelector("#steelman").textContent.trim(),
    defense: document.querySelector("#defense").textContent.trim(),
    error: document.querySelector("#err-stress").textContent.trim(),
  }));
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: EDGE, headless: "new", defaultViewport: { width: 1366, height: 900, deviceScaleFactor: 1.5 } });
  const results = { url: URL, at: new Date().toISOString() };
  try {
    const page = await browser.newPage();
    page.on("dialog", (d) => d.accept());

    // ---- Main demo session ----
    await startSession(page);
    await sleep(600);
    await (await page.$("#view-scaffold")).screenshot({ path: out("step1-scaffold.png") });

    await page.click("#to-draft");
    await page.type("#draft", GOOD_DRAFT, { delay: 0 });
    await sleep(300);
    await (await page.$("#view-draft")).screenshot({ path: out("step2-draft.png") });

    await page.click("#to-coach");
    await page.type("#msg", "Is my main claim clear enough?");
    await page.click("#btn-send");
    await page.waitForFunction(() => document.querySelectorAll("#messages li.msg.coach:not(.typing)").length >= 2 ||
      document.querySelector("#err-coach").textContent.trim(), { timeout: 60000 });
    await sleep(800);
    results.coachError = await page.$eval("#err-coach", (e) => e.textContent.trim());
    await (await page.$("#view-coach")).screenshot({ path: out("step3-coach.png") });

    results.demo = await runStress(page);
    await (await page.$("#view-stress")).screenshot({ path: out("step4-stress.png") });

    // ---- Weak-argument test (fresh session, Stress Test straight after the draft) ----
    const page2 = await browser.newPage();
    page2.on("dialog", (d) => d.accept());
    await startSession(page2);
    await page2.click("#to-draft");
    await page2.type("#draft", WEAK_DRAFT, { delay: 0 });
    await page2.click("#to-coach");
    results.weak = await runStress(page2);
    results.weakWords = WEAK_DRAFT.trim().split(/\s+/).length;
  } catch (e) {
    results.failure = String(e && e.message || e);
  } finally {
    await browser.close();
  }
  fs.writeFileSync(out("capture-results.json"), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
})();
