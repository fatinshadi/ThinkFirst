// T4 evidence: three typical uses on the LIVE app after the final update, each screenshot stamped with the time.
// Run in the 16.15-16.30 buffer on 17 Dec, from the repo root:  node finale/t4/capture-t4.cjs
// Output: finale/t4/t4-1-think.png, t4-2-coach.png, t4-3-stress-loop.png and finale/t4/t4-log.txt
// The time banner is added by this script on top of the page (it is not part of the app).
const fs = require("fs");
const path = require("path");
const puppeteer = require(path.join(__dirname, "..", "..", "demo-video", "node_modules", "puppeteer-core"));
const URL = "https://d1dpg39tlb7ks8.cloudfront.net/";
const OUT = __dirname;
const log = [];
const myt = () => new Date().toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "medium" }) + " (Malaysia time)";
const note = (s) => { log.push(myt() + "  " + s); fs.writeFileSync(path.join(OUT, "t4-log.txt"), log.join("\n") + "\n"); };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    headless: "new",
    defaultViewport: { width: 1280, height: 900, deviceScaleFactor: 1 },
  });
  try {
    const page = await browser.newPage();
    page.on("dialog", (d) => d.accept());
    const set = (sel, v) => page.$eval(sel, (el, t) => { el.value = t; el.dispatchEvent(new Event("input", { bubbles: true })); }, v);
    const click = (sel) => page.$eval(sel, (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
    const visible = (sel) => page.waitForFunction((s) => { const e = document.querySelector(s); return e && !e.hidden && e.offsetParent !== null; }, { timeout: 45000 }, sel);
    // Time banner fixed at the top of the screenshot, so the time is visible in the image.
    const stamp = (label) => page.evaluate((text) => {
      let b = document.getElementById("t4-stamp");
      if (!b) { b = document.createElement("div"); b.id = "t4-stamp"; document.body.prepend(b); }
      b.textContent = text;
      b.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;background:#12303A;color:#FFD95A;font:700 16px Segoe UI,sans-serif;padding:8px 14px";
    }, "T4 check · " + label + " · " + URL + " · " + myt());
    const snap = async (name, label) => { await stamp(label); await page.screenshot({ path: path.join(OUT, name), fullPage: false }); note("saved " + name + " (" + label + ")"); };

    await page.goto(URL, { waitUntil: "networkidle2" });
    // Use 1: Think - topic and stance give three thinking questions.
    await set("#topic", "Should Malaysian secondary schools ban phones during class?");
    await set("#audience", "School principal");
    await set("#stance", "Yes during lessons, but students can use them at break.");
    await click("#btn-scaffold");
    await page.waitForFunction(() => document.querySelector("#prompts") && document.querySelector("#prompts").children.length > 0, { timeout: 45000 });
    await page.evaluate(() => document.querySelector("#view-scaffold").scrollIntoView());
    await snap("t4-1-think.png", "Use 1 of 3: Think (scaffold)");

    // Use 2: Coach - a normal question about the draft.
    await click("#to-draft");
    await set("#draft", "Phones should be banned during lessons in Malaysian secondary schools. When phones are on the desk, students check notifications instead of listening, and teachers lose time asking them to put the phones away. A ban only during lessons still lets students call their parents at break, so it is fair. Some people say phones help with research, but schools already have computer labs for that.");
    await click("#to-coach");
    await set("#msg", "Is my main claim clear enough?");
    await click("#btn-send");
    await page.waitForFunction(() => document.querySelectorAll("#messages .msg").length >= 3 && !/Coach is thinking/i.test(document.querySelector("#messages").textContent), { timeout: 45000 });
    await page.evaluate(() => document.querySelector("#view-coach").scrollIntoView());
    await snap("t4-2-coach.png", "Use 2 of 3: Coach");

    // Use 3: Stress Test, then the Defend and Improve loop to a re-test.
    await click("#btn-stress");
    await visible("#stress-result");
    await page.type("#defend-answer", "Teachers can still plan research tasks in the computer lab or allow phones for a set activity, so the ban removes distraction without removing research.");
    await click("#btn-defend");
    await visible("#defend-feedback");
    await click("#revise");
    await visible("#fix-list");
    await set("#draft", "Phones should be banned during lessons in Malaysian secondary schools, but teachers may allow them for a planned activity. In my class, several students checked their phones every lesson and our teacher often stopped to take them away. A lesson-only ban removes that distraction while students can still contact parents at break, and parents can call the school office in an emergency. Phones can help with research, so teachers can permit them for set tasks, and other research can be done in the computer lab.");
    await click("#fix-retest");
    await page.waitForFunction(() => { const r = document.querySelector("#ps-row"); return r && /After/.test(r.textContent); }, { timeout: 60000 });
    await page.evaluate(() => document.querySelector("#progress-strip").scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, -60));
    await snap("t4-3-stress-loop.png", "Use 3 of 3: Stress Test and Defend and Improve loop");
    note("ALL 3 USES WORKED");
  } catch (e) {
    note("FAIL " + (e && e.message));
  } finally {
    await browser.close();
  }
})();
