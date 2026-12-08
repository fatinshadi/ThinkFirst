// Joins the 4 live-app step screenshots into one 2x2 image for the submission form.
// Output: pitch-deck/CA26_She++_UNIMAS_UI.png. Writes make-ui-collage.log.
const fs = require("fs");
const path = require("path");
const puppeteer = require(path.join(__dirname, "..", "demo-video", "node_modules", "puppeteer-core"));

const A = path.join(__dirname, "assets");
const LOG = path.join(__dirname, "make-ui-collage.log");
const img = (f) => "data:image/png;base64," + fs.readFileSync(path.join(A, f)).toString("base64");
const steps = [
  ["1", "Think", "Topic + stance → 3 thinking prompts", "step1-scaffold.png"],
  ["2", "Draft", "The student writes in their own words", "step2-draft.png"],
  ["3", "Coach", "Socratic questions. It never writes the essay", "step3-coach.png"],
  ["4", "Stress Test", "Original thinking score, steelman, defense question", "step4-stress.png"],
];

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Nunito:wght@700;800&display=swap">
<style>
  *{box-sizing:border-box} body{margin:0;width:2400px;background:#F6FBF9;font-family:Nunito,"Segoe UI",sans-serif;color:#12303A;padding:60px 70px 50px}
  header{display:flex;align-items:baseline;gap:28px;margin-bottom:40px}
  h1{font-family:"Bricolage Grotesque","Segoe UI",sans-serif;font-weight:800;font-size:78px;margin:0;letter-spacing:-.02em}
  h1 span{color:#2B2194} .sub{font-size:32px;font-weight:700;color:#3F5B63}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:44px}
  .cell{background:#fff;border:4px solid #12303A;border-radius:32px;overflow:hidden;box-shadow:10px 12px 0 rgba(43,33,148,.14)}
  .lab{display:flex;align-items:center;gap:18px;padding:20px 26px;border-bottom:4px solid #12303A}
  .n{width:56px;height:56px;border-radius:50%;background:#FFB347;border:4px solid #12303A;display:grid;place-items:center;font-weight:800;font-size:30px}
  .t{font-weight:800;font-size:36px} .d{font-weight:700;font-size:26px;color:#3F5B63;margin-left:auto}
  .shot{aspect-ratio:16/9;background-size:cover;background-position:center top}
  footer{margin-top:36px;font-size:28px;font-weight:700;color:#3F5B63;display:flex;justify-content:space-between}
</style></head><body>
<header><h1>Think<span>First</span></h1><div class="sub">The AI that won't write your essay · live app on Amazon Bedrock</div></header>
<div class="grid">${steps.map(([n, t, d, f]) => `<div class="cell"><div class="lab"><div class="n">${n}</div><div class="t">${t}</div><div class="d">${d}</div></div><div class="shot" style="background-image:url(${img(f)})"></div></div>`).join("")}</div>
<footer><span>Team She++ · Universiti Malaysia Sarawak (UNIMAS) · AWS CendekiAwan 2026 · Smart Education</span><span>d1dpg39tlb7ks8.cloudfront.net</span></footer>
</body></html>`;

(async () => {
  const browser = await puppeteer.launch({ executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", headless: "new", defaultViewport: { width: 2400, height: 1000, deviceScaleFactor: 1 } });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const out = path.join(__dirname, "CA26_She++_UNIMAS_UI.png");
    await page.screenshot({ path: out, fullPage: true });
    const dims = await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]);
    fs.writeFileSync(LOG, `OK ${dims.join("x")} ${(fs.statSync(out).size / 1048576).toFixed(2)} MB\n`);
  } catch (e) {
    fs.writeFileSync(LOG, "FAILED " + ((e && e.message) || e) + "\n");
  } finally { await browser.close(); }
})();
