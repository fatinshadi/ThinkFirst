// Builds the ThinkFirst pitch deck (16:9 PowerPoint) for AWS CendekiAwan 2026.
// Run:  node build-deck.js   ->  CA26_She++_UNIMAS_Deck.pptx
// Anything we could not verify is shown as an apricot "[ADD: ...]" box so it is easy to find and replace.
const fs = require("fs");
const path = require("path");
const PptxGenJS = require("pptxgenjs");

// ---------- Team details ----------
const TEAM = "She++";
const UNIVERSITY = "Universiti Malaysia Sarawak (UNIMAS)";
const LEAD = "Nur Fatin binti Shadi";
const MEMBERS = [LEAD + " (Team Lead)", "Cyristal Lissa anak Riky Jackson", "Amanda Ravenski Embun anak Francis"];
const CATEGORY = "Smart Education";
const OUT = "CA26_She++_UNIMAS_Deck.pptx";
const LIVE_URL = "https://d1dpg39tlb7ks8.cloudfront.net/";

// ---------- Look (same palette as the app) ----------
const C = {
  ink: "12303A", ink2: "3F5B63", paper: "F6FBF9", white: "FFFFFF",
  mint: "CDEFE3", indigo: "2B2194", apricot: "FFB347", lilac: "CFC6FF",
  yellow: "FFD95A", teal: "3CC8A0", line: "12303A",
};
const HEAD = "Segoe UI Black";
const BODY = "Segoe UI";

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in (16:9)
pptx.author = `${TEAM}, ${UNIVERSITY}`;
pptx.company = "UNIMAS";
pptx.title = "ThinkFirst - AWS CendekiAwan 2026";

const W = 13.333;
let slideNo = 0;
const asset = (f) => path.join(__dirname, "assets", f);
const hasAsset = (f) => fs.existsSync(asset(f));

// ---------- Helpers ----------
function base(opts = {}) {
  const s = pptx.addSlide();
  slideNo++;
  s.background = { color: opts.bg || C.paper };
  if (!opts.noFooter) {
    s.addText(`ThinkFirst  |  ${TEAM}, UNIMAS  |  AWS CendekiAwan 2026`, {
      x: 0.5, y: 7.0, w: 9, h: 0.35, fontFace: BODY, fontSize: 10, color: C.ink2,
    });
    s.addText(String(slideNo), { x: W - 1.0, y: 7.0, w: 0.5, h: 0.35, fontFace: BODY, fontSize: 10, color: C.ink2, align: "right" });
  }
  return s;
}

function header(s, kicker, title, criterion) {
  s.addShape(pptx.ShapeType.rect, { x: 0.5, y: 0.45, w: 0.12, h: 0.95, fill: { color: C.apricot }, line: { color: C.apricot } });
  s.addText(kicker, { x: 0.8, y: 0.35, w: 8.5, h: 0.4, fontFace: BODY, fontSize: 13, bold: true, color: C.indigo });
  s.addText(title, { x: 0.8, y: 0.7, w: 10.2, h: 0.8, fontFace: HEAD, fontSize: 30, color: C.ink });
  if (criterion) {
    s.addShape(pptx.ShapeType.roundRect, {
      x: W - 3.3, y: 0.5, w: 2.8, h: 0.5, rectRadius: 0.25,
      fill: { color: C.mint }, line: { color: C.line, width: 1.5 },
    });
    s.addText("Judging: " + criterion, { x: W - 3.3, y: 0.5, w: 2.8, h: 0.5, fontFace: BODY, fontSize: 12, bold: true, color: C.ink, align: "center" });
  }
}

function card(s, x, y, w, h, { fill = C.white, title, body, titleColor = C.ink, size = 15 } = {}) {
  s.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.18, fill: { color: fill }, line: { color: C.line, width: 1.5 },
    shadow: { type: "outer", color: C.indigo, opacity: 0.12, blur: 0, offset: 4, angle: 45 },
  });
  const parts = [];
  if (title) parts.push({ text: title, options: { fontFace: HEAD, fontSize: size + 3, color: titleColor, breakLine: true } });
  if (body) {
    const lines = Array.isArray(body) ? body : [body];
    lines.forEach((l) => parts.push({ text: l, options: { fontFace: BODY, fontSize: size, color: C.ink, breakLine: true, paraSpaceBefore: 4 } }));
  }
  s.addText(parts, { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: h - 0.24, valign: "top" });
}

function todo(s, x, y, w, h, text) {
  s.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.15, fill: { color: "FFF1DC" }, line: { color: "B86E00", width: 1.5, dashType: "dash" },
  });
  s.addText(text, { x: x + 0.2, y, w: w - 0.4, h, fontFace: BODY, fontSize: 14, bold: true, color: "7A3E00", valign: "middle" });
}

function bullets(s, items, x, y, w, h, size = 17) {
  s.addText(items.map((t) => ({ text: t, options: { bullet: { indent: 18 }, breakLine: true, paraSpaceAfter: 6 } })), {
    x, y, w, h, fontFace: BODY, fontSize: size, color: C.ink, valign: "top",
  });
}

// =========================================================
// 1. Title
// =========================================================
{
  const s = base({ bg: C.paper, noFooter: true });
  s.addShape(pptx.ShapeType.ellipse, { x: 9.3, y: -1.6, w: 5.5, h: 5.0, fill: { color: C.mint }, line: { color: C.mint } });
  s.addShape(pptx.ShapeType.ellipse, { x: -1.5, y: 5.2, w: 4.5, h: 3.8, fill: { color: C.lilac, transparency: 40 }, line: { color: C.lilac, transparency: 40 } });
  s.addText("AWS CendekiAwan 2026  ·  " + CATEGORY, { x: 0.8, y: 0.8, w: 9, h: 0.4, fontFace: BODY, fontSize: 14, bold: true, color: C.indigo });
  s.addText("ThinkFirst", { x: 0.8, y: 1.4, w: 9, h: 1.3, fontFace: HEAD, fontSize: 66, color: C.ink });
  s.addText([
    { text: "AI that makes you ", options: { color: C.ink } },
    { text: "think harder", options: { color: C.indigo } },
    { text: ", not stop thinking.", options: { color: C.ink } },
  ], { x: 0.8, y: 2.75, w: 9.5, h: 0.8, fontFace: HEAD, fontSize: 28 });
  s.addText("A Socratic writing coach on Amazon Bedrock. It asks the questions. Students write the essay.",
    { x: 0.8, y: 3.6, w: 8.8, h: 0.8, fontFace: BODY, fontSize: 18, color: C.ink2 });
  card(s, 0.8, 4.5, 7.2, 2.4, {
    fill: C.white, size: 14,
    title: `Team ${TEAM} · ${UNIVERSITY}`,
    body: MEMBERS.map((m, i) => `${i + 1}. ${m}`),
  });
  if (hasAsset("step1-hero.png")) s.addImage({ path: asset("step1-hero.png"), x: 8.4, y: 3.3, w: 4.4, h: 2.47 });
  s.addNotes("Hi, we are team She++ from UNIMAS. ThinkFirst is an AI writing coach that refuses to write your essay. Instead it asks the questions that make you think, then stress-tests your argument.");
}

// =========================================================
// 2. The problem (Real Problem)
// =========================================================
{
  const s = base();
  header(s, "1 · THE PROBLEM", "Students let AI do the thinking", "Real Problem");
  bullets(s, [
    "Students paste the assignment into a chatbot and hand in what it writes.",
    "The essay gets done, but the thinking (forming a claim, weighing objections, finding evidence) is skipped.",
    "Lecturers can't reliably tell AI text from student text, and bans or detectors only punish after the fact.",
    "Who has it: university students in Malaysia writing essays, reports and reflections, and the lecturers who grade them.",
  ], 0.8, 1.8, 7.4, 4.6, 18);
  card(s, 8.6, 1.8, 4.2, 2.3, { fill: C.mint, title: "Who it affects", body: "Every undergraduate who writes essays, reports or reflections, and every lecturer who has to grade them." });
  card(s, 8.6, 4.4, 4.2, 2.0, {
    fill: C.yellow, title: "40+ programmes, 10 faculties",
    body: "UNIMAS alone offers more than 40 undergraduate programmes across 10 faculties, where students write essays, reports and reflections. Source: unimas.my, accessed 8 Dec 2026.",
    size: 12,
  });
  s.addNotes("Start with the problem, not the logo. The 40+ programmes / 10 faculties figure is from the UNIMAS homepage (unimas.my), accessed 8 Dec 2026.");
}

// =========================================================
// 3. Today vs ThinkFirst (Fresh Idea)
// =========================================================
{
  const s = base();
  header(s, "2 · WHAT PEOPLE USE TODAY, AND WHY AI", "An AI that refuses to ghostwrite", "Fresh Idea");
  const rows = [
    [{ text: "Today", options: { bold: true, color: C.white, fill: { color: C.ink } } },
     { text: "What it does", options: { bold: true, color: C.white, fill: { color: C.ink } } },
     { text: "What's missing", options: { bold: true, color: C.white, fill: { color: C.ink } } }],
    ["General chatbots", "Write the essay for you", "No thinking practice; encourages copying"],
    ["Grammar tools", "Fix language and style", "Don't question the argument"],
    ["AI detectors / bans", "Catch or block AI use", "Punish after the fact; unreliable"],
    ["Tutors / lecturers", "Socratic questioning", "Not available 24/7 for every student"],
  ];
  s.addTable(rows, {
    x: 0.8, y: 1.8, w: 7.6, colW: [2.1, 2.5, 3.0], fontFace: BODY, fontSize: 14, color: C.ink,
    border: { type: "solid", color: "9DB3B0", pt: 1 }, fill: { color: C.white }, rowH: 0.62,
  });
  card(s, 8.8, 1.8, 4.0, 4.6, {
    fill: C.lilac, title: "Why it needs AI",
    body: [
      "Every student's argument is different. ThinkFirst reads their own topic, stance and draft and asks questions about that argument, not a generic checklist.",
      "It does this instantly, for every student, at any hour: the part a human tutor can't scale.",
    ],
  });
  s.addNotes("Key difference: other AI tools give answers. ThinkFirst gives questions, and it refuses to write paragraphs even when asked.");
}

// =========================================================
// 4. How it works (the 4 steps)
// =========================================================
{
  const s = base();
  header(s, "HOW IT WORKS", "Four steps. The student writes every word.", "Easy to Use");
  const steps = [
    ["1  Think", C.mint, "Enter topic, audience and a rough stance. Get 3 thinking prompts: Core Claim, Counterargument, Evidence."],
    ["2  Draft", C.lilac, "Write in your own words. Live word count; the Stress Test unlocks at 20+ words."],
    ["3  Coach", C.apricot, "Chat with a Socratic coach: one strength, one logical gap, one guiding question. It never writes for you."],
    ["4  Stress Test", C.yellow, "Original Thinking Score (1-10), the strongest counterargument, and one Defense Question."],
  ];
  steps.forEach(([t, fill, b], i) => card(s, 0.8 + i * 3.08, 1.85, 2.85, 3.5, { fill, title: t, body: b, size: 14 }));
  s.addText("No login. No install. Works on phones and laptops.  ·  \"Try an example\" fills in a Malaysian topic in one click.", {
    x: 0.8, y: 5.65, w: 11.8, h: 0.6, fontFace: BODY, fontSize: 16, bold: true, color: C.indigo,
  });
  s.addNotes("Walk through the four steps in the same order as the demo video.");
}

// =========================================================
// 5. Screenshots of the main flow (Easy to Use)
// =========================================================
{
  const s = base();
  header(s, "4 · THE MAIN FLOW", "What students see", "Easy to Use");
  // Real screenshots from the live app (demo session). Sizes keep each image's own aspect ratio.
  const H = 2.9;
  const shots = [
    ["step1-hero.png", 1366 / 768, "1 Think: topic + rough stance"],
    ["step3-coach.png", 1344 / 1130, "3 Coach: strength, gap, one question"],
    ["step4-stress.png", 1344 / 1463, "4 Stress Test: score, steelman, defense"],
  ];
  let x = 0.8;
  shots.forEach(([file, ratio, caption]) => {
    const w = H * ratio;
    if (hasAsset(file)) {
      s.addImage({ path: asset(file), x, y: 1.75, w, h: H });
      s.addShape(pptx.ShapeType.rect, { x, y: 1.75, w, h: H, fill: { type: "none" }, line: { color: C.line, width: 1 } });
    } else {
      todo(s, x, 1.75, w, H, "[ADD: " + caption + "]");
    }
    s.addText(caption, { x, y: 1.75 + H + 0.05, w, h: 0.4, fontFace: BODY, fontSize: 12, color: C.ink2 });
    x += w + 0.15;
  });
  card(s, 0.8, 5.25, 11.7, 1.4, {
    fill: C.white, title: "Built for every student",
    body: "Accessibility panel: text size, high contrast, dyslexia-friendly spacing, reduce motion  ·  WCAG 2.2 AA contrast  ·  keyboard and screen-reader friendly  ·  works on phones.",
    size: 13,
  });
  s.addNotes("Real screenshots from the live app (demo session with an example draft). Show the same flow in the demo video.");
}

// =========================================================
// 6. Architecture (Built on AWS)
// =========================================================
{
  const s = base();
  header(s, "3 · ARCHITECTURE", "Serverless on AWS, Bedrock at the core", "Built on AWS");
  const box = (x, y, w, h, fill, title, body) => card(s, x, y, w, h, { fill, title, body, size: 12 });
  const arrow = (x1, y1, x2, y2) => s.addShape(pptx.ShapeType.line, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color: C.ink, width: 2, endArrowType: "triangle" } });
  box(0.6, 2.5, 1.9, 1.4, C.white, "Student", "Browser, phone or laptop");
  box(3.0, 2.5, 2.2, 1.4, C.mint, "CloudFront", "HTTPS, one domain");
  box(5.7, 1.65, 2.4, 1.25, C.white, "Amazon S3", "Private bucket: HTML/CSS/JS");
  box(5.7, 3.4, 2.4, 1.4, C.lilac, "API Gateway", "HTTP API, POST /api, throttling 20/s, burst 50");
  box(8.6, 3.4, 2.0, 1.4, C.apricot, "AWS Lambda", "Node.js 22, prompts + guards");
  box(11.0, 3.15, 1.95, 1.9, C.yellow, "Amazon Bedrock", "Claude Haiku 4.5, fallback Amazon Nova 2 Lite");
  box(8.6, 5.25, 2.0, 1.05, C.white, "CloudWatch", "Timing + status only");
  arrow(2.5, 3.2, 3.0, 3.2);
  arrow(5.2, 2.9, 5.7, 2.3);
  arrow(5.2, 3.5, 5.7, 4.0);
  arrow(8.1, 4.1, 8.6, 4.1);
  arrow(10.6, 4.1, 11.0, 4.1);
  arrow(9.6, 4.8, 9.6, 5.25);
  s.addText([
    { text: "Why Claude Haiku 4.5: ", options: { bold: true } },
    { text: "fast and low cost, and it follows strict rules (never write the essay). Nova 2 Lite keeps the app running if Haiku is busy.  " },
    { text: "Region: ", options: { bold: true } },
    { text: "ap-southeast-5 (Malaysia), deployed with CloudFormation. No access keys: least-privilege IAM role + SSO." },
  ], { x: 0.6, y: 1.55, w: 4.9, h: 0.85, fontFace: BODY, fontSize: 11, color: C.ink, valign: "top" });
  s.addNotes("Request flow: browser to CloudFront; static files from private S3; /api goes to API Gateway, then Lambda, which calls Bedrock (Haiku 4.5, Nova 2 Lite fallback). Only timing and status codes are logged; no student text.");
}

// =========================================================
// 7. Trust and safety (supports Built on AWS + Usable in Real Life)
// =========================================================
{
  const s = base();
  header(s, "TRUST BY DESIGN", "Safe for a real classroom", "Usable in Real Life");
  const items = [
    ["Never writes the essay", C.mint, "Coach prompt forbids sentences, paragraphs and rewrites; requests are turned into thinking questions."],
    ["Scores real writing only", C.lilac, "The Stress Test needs 20+ words of the student's own draft. Topic and stance are context, not scored."],
    ["Privacy", C.apricot, "Students' text is never logged. Score history stays in the student's own browser."],
    ["Fair use for a class", C.yellow, "API throttling so one class can't overload it; friendly \"busy\" message instead of errors."],
  ];
  items.forEach(([t, fill, b], i) => card(s, 0.8 + (i % 2) * 6.1, 1.8 + Math.floor(i / 2) * 2.45, 5.8, 2.2, { fill, title: t, body: b, size: 15 }));
  s.addNotes("These are the things a lecturer or faculty will ask before using it with real students.");
}

// =========================================================
// 8. Impact (Clear Impact)
// =========================================================
{
  const s = base();
  header(s, "5 · IMPACT", "Students practise thinking, not copying", "Clear Impact");
  bullets(s, [
    "Every session ends with an Original Thinking Score, so students see exactly where their argument is weak.",
    "Progress is built in: the app compares each score with the student's last one (\"Last time → Now\").",
    "Students leave with their own draft plus a saved summary (txt, Word or PDF) to show their lecturer.",
  ], 0.8, 1.8, 6.2, 2.9, 16);
  card(s, 0.8, 4.85, 6.2, 1.55, {
    fill: C.yellow, title: "Estimate: cost of impact",
    body: "≈ 550 full coaching sessions per RM50 (from our ≈RM0.09 per-session cost estimate, slide 10).", size: 13,
  });
  card(s, 7.3, 1.8, 5.5, 1.95, {
    fill: C.mint, title: "Measured in our tests",
    body: [
      "Empty and 5-word drafts are blocked before the AI runs: no fake scores for no thinking.",
      "Weak, circular 30-word argument: 1/10 (Early stage). Reasoned 58-word demo draft: 6/10 (Developing). Live app, 8 Dec 2026, one run each.",
    ], size: 12,
  });
  card(s, 7.3, 3.95, 5.5, 2.45, {
    fill: C.lilac, title: "Illustrative persona (not a real user): Aina, 2nd-year student",
    body: [
      "Before: drafts assignments with a chatbot the night before, then can't defend her argument in tutorials.",
      "With ThinkFirst: writes her own claim, the coach shows her one gap, and the Stress Test tells her what a critic would say before her lecturer does.",
    ],
    size: 11,
  });
  s.addNotes("Aina is a persona to show the experience, not a real tester; say \"a student like Aina\". The measured results above are real (live app, 8 Dec 2026). The cost figure is an estimate. End the demo video with the 1/10 vs 6/10 result.");
}

// =========================================================
// 9. First real users (Usable in Real Life)
// =========================================================
{
  const s = base();
  header(s, "6 · FIRST REAL USERS", "Ready for a UNIMAS classroom", "Usable in Real Life");
  card(s, 0.8, 1.8, 5.9, 2.6, {
    fill: C.mint, title: "How a lecturer starts tomorrow",
    body: ["1. Share one link with the class.", "2. Students do the 4 steps before submitting.", "3. Students hand in their saved summary with the essay."],
  });
  card(s, 0.8, 4.6, 5.9, 1.8, { fill: C.white, title: "No setup", body: "No accounts, no install, works on a phone. Nothing to buy for a pilot." });
  card(s, 7.1, 1.8, 5.7, 2.6, {
    fill: C.lilac, title: "Proposed pilot",
    body: [
      "Who: one UNIMAS course with written assignments (lecturer to be approached).",
      "When: next semester, after Round 1.",
      "Measure: average Thinking Score change after one coach round, % of students who revise before submitting, and lecturer feedback via the in-app form.",
    ], size: 12,
  });
  card(s, 7.1, 4.6, 5.7, 1.8, {
    fill: C.white, title: "Tested so far",
    body: "Live app tested end to end by Team She++ on 8 Dec 2026: the full 4-step flow, the short-draft guard and the weak-argument test (results on slide 8).", size: 12,
  });
  s.addNotes("Say \"proposed pilot\" - it hasn't happened yet. \"Tested so far\" is only what we really did.");
}

// =========================================================
// 10. Can grow + cost (Can Grow)
// =========================================================
{
  const s = base();
  header(s, "7 · HOW IT GROWS", "From one class to every campus", "Can Grow");
  card(s, 0.8, 1.8, 5.9, 4.5, {
    fill: C.white, title: "Scales automatically",
    body: [
      "Serverless: CloudFront, Lambda and Bedrock scale with demand; no servers to manage.",
      "Next: Bahasa Melayu support, more universities and schools, and an option to plug into the campus learning system.",
      "Same 4 steps work for any subject that needs an argument: essays, reports, debates, reflections.",
    ],
    size: 15,
  });
  card(s, 7.1, 1.8, 5.7, 2.9, {
    fill: C.yellow, title: "Cost per student session (estimate)",
    body: [
      "≈ US$0.02 (about RM0.09) for a full session: scaffold + 5 coach messages + 1 Stress Test with Claude Haiku 4.5.",
      "Assumes ~11k input + ~1.5k output tokens at on-demand list prices. Lambda, API Gateway and CloudFront add well under 1 cent.",
    ],
    size: 13,
  });
  card(s, 7.1, 4.9, 5.7, 1.4, {
    fill: C.mint, title: "Budget-friendly for a campus",
    body: "≈ 550 full sessions per RM50 (estimate). Throttling and the 20-word guard stop wasted AI calls.", size: 12,
  });
  s.addText("Estimate based on public on-demand list prices; actual cost may differ.", {
    x: 7.1, y: 6.38, w: 5.7, h: 0.3, fontFace: BODY, fontSize: 9, italic: true, color: C.ink2,
  });
  s.addNotes("Cost is an estimate from public on-demand pricing; say so in the video.");
}

// =========================================================
// 11. One-line takeaway (Clear Pitch)
// =========================================================
{
  const s = base({ bg: C.mint });
  s.addShape(pptx.ShapeType.ellipse, { x: 9.8, y: -1.4, w: 4.6, h: 4.2, fill: { color: C.white, transparency: 40 }, line: { color: C.white, transparency: 40 } });
  s.addText("8 · ONE-LINE TAKEAWAY", { x: 0.8, y: 0.9, w: 9, h: 0.4, fontFace: BODY, fontSize: 14, bold: true, color: C.indigo });
  s.addText("ThinkFirst is the AI that won't write your essay, so Malaysian students learn to think for themselves.", {
    x: 0.8, y: 1.6, w: 11.5, h: 2.2, fontFace: HEAD, fontSize: 36, color: C.ink, valign: "top",
  });
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.8, y: 4.2, w: 7.5, h: 0.8, rectRadius: 0.4, fill: { color: C.apricot }, line: { color: C.line, width: 1.5 },
  });
  s.addText([
    { text: "Try it live:  ", options: { bold: true } },
    { text: LIVE_URL, options: { hyperlink: { url: LIVE_URL }, color: C.ink, underline: true } },
  ], { x: 1.0, y: 4.2, w: 7.1, h: 0.8, fontFace: BODY, fontSize: 18, color: C.ink, valign: "middle" });
  card(s, 0.8, 5.15, 11.7, 1.6, {
    fill: C.white, title: `Team ${TEAM} · ${UNIVERSITY} · ${CATEGORY}`,
    body: MEMBERS.join("  ·  "), size: 13,
  });
  s.addNotes("Finish on this line and the live link.");
}

pptx.writeFile({ fileName: path.join(__dirname, OUT) }).then((f) => console.log("Wrote " + f + " (" + slideNo + " slides)"));
