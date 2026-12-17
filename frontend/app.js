// ThinkFirst UI. Talks only to /api on the same origin (CloudFront). No keys, no direct Bedrock calls.
// API contract (unchanged): POST /api { action: "scaffold" | "coach" | "stress", ... } -> { text } or { error }.
"use strict";

const $ = (id) => document.getElementById(id);
const SVG_NS = "http://www.w3.org/2000/svg";

function icon(id) {
  const s = document.createElementNS(SVG_NS, "svg");
  s.setAttribute("class", "icon");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  const u = document.createElementNS(SVG_NS, "use");
  u.setAttribute("href", "#" + id);
  s.append(u);
  return s;
}

// =====================================================================
// Accessibility preferences (saved in localStorage when available)
// =====================================================================
const PREF_KEY = "thinkfirst-a11y";
const osReducedMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const DEFAULT_PREFS = { text: "100", contrast: false, spacing: false, motion: osReducedMotion.matches };
let storageOk = true;

function loadPrefs() {
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const p = JSON.parse(raw) || {};
    return {
      text: ["100", "125", "150"].includes(String(p.text)) ? String(p.text) : "100",
      contrast: p.contrast === true,
      spacing: p.spacing === true,
      motion: typeof p.motion === "boolean" ? p.motion : DEFAULT_PREFS.motion,
    };
  } catch {
    storageOk = false;
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs() {
  try {
    window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    storageOk = true;
  } catch {
    storageOk = false;
  }
  $("a11y-note").textContent = storageOk
    ? "Saved on this device."
    : "Can't save on this device. Settings last until you close the page.";
}

function setToggle(id, on) {
  const b = $(id);
  b.setAttribute("aria-pressed", String(on));
  b.querySelector(".state").textContent = on ? "On" : "Off";
}

function applyPrefs() {
  const root = document.documentElement;
  root.dataset.text = prefs.text;
  root.classList.toggle("hc", prefs.contrast);
  root.classList.toggle("dys", prefs.spacing);
  root.classList.toggle("rm", prefs.motion);
  document.querySelectorAll(".seg button").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.size === prefs.text));
  });
  setToggle("t-contrast", prefs.contrast);
  setToggle("t-spacing", prefs.spacing);
  setToggle("t-motion", prefs.motion);
}

const prefs = loadPrefs();
applyPrefs();
if (!storageOk) savePrefs();

const reduceMotion = () => prefs.motion || osReducedMotion.matches;
const scrollMode = () => (reduceMotion() ? "auto" : "smooth");

// ---------- Panel: non-modal dialog. Escape closes, focus returns to the button, never trapped. ----------
const a11yBtn = $("a11y-btn");
const a11yPanel = $("a11y-panel");
const a11yWrap = a11yBtn.closest(".a11y");

function openPanel() {
  a11yPanel.hidden = false;
  a11yBtn.setAttribute("aria-expanded", "true");
  const first = a11yPanel.querySelector('.seg button[aria-pressed="true"]') || a11yPanel.querySelector("button");
  first.focus();
}

function closePanel(returnFocus) {
  if (a11yPanel.hidden) return;
  a11yPanel.hidden = true;
  a11yBtn.setAttribute("aria-expanded", "false");
  if (returnFocus) a11yBtn.focus();
}

a11yBtn.addEventListener("click", () => (a11yPanel.hidden ? openPanel() : closePanel(true)));
$("a11y-close").addEventListener("click", () => closePanel(true));

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !a11yPanel.hidden) {
    e.preventDefault();
    closePanel(true);
  }
});

// Tabbing or clicking outside closes the panel without moving focus (no trap).
a11yWrap.addEventListener("focusout", (e) => {
  if (!a11yPanel.hidden && e.relatedTarget && !a11yWrap.contains(e.relatedTarget)) closePanel(false);
});
document.addEventListener("pointerdown", (e) => {
  if (!a11yPanel.hidden && !a11yWrap.contains(e.target)) closePanel(false);
});

document.querySelectorAll(".seg button").forEach((b) => {
  b.addEventListener("click", () => {
    prefs.text = b.dataset.size;
    applyPrefs();
    savePrefs();
  });
});

[["t-contrast", "contrast"], ["t-spacing", "spacing"], ["t-motion", "motion"]].forEach(([id, key]) => {
  $(id).addEventListener("click", () => {
    prefs[key] = !prefs[key];
    applyPrefs();
    savePrefs();
  });
});

$("a11y-reset").addEventListener("click", () => {
  Object.assign(prefs, DEFAULT_PREFS, { motion: osReducedMotion.matches });
  applyPrefs();
  savePrefs();
  a11yPanel.querySelector('.seg button[aria-pressed="true"]').focus();
});

// =====================================================================
// App
// =====================================================================
const OPENING =
  "I won't write your paragraphs for you because that's your thinking muscle to build. " +
  "Share what you're stuck on in your draft, or ask me to challenge your argument.";

const EXAMPLE = {
  topic: "Should Malaysian universities ban AI writing tools?",
  audience: "UNIMAS lecturers",
  stance: "Banning them doesn't work because students already use them; teaching critical thinking is better.",
};

const PROMPT_LABELS = ["Core Claim Check", "Counterargument and Blind Spot", "Evidence and Logic Check"];
const PROMPT_ICONS = ["i-target", "i-swap", "i-search"];
const VIEW_STEP = { topic: 1, scaffold: 1, draft: 2, coach: 3, stress: 4 };
// defenses: the student's own answers to defense questions this session ({ question, answer }), sent with re-tests.
const state = { scaffold: "", prompts: [], history: [], coachDraft: null, attempts: [], defenses: [], stressing: false, scaffolding: false, defending: false, weaking: false };
const MAX_DEFENSES = 3;

// ---------- helpers ----------
// ---------- Safe light-markdown rendering (DOM nodes + textContent only; never innerHTML on model text) ----------
// prepText: drop code fences, backticks, heading marks, quote marks, list markers and rules. Keeps * for bold/italics.
function prepText(s) {
  return String(s || "")
    .replace(/\r\n?/g, "\n")
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/`/g, "")
    .replace(/^[ \t]*#{1,6}[ \t]*/gm, "")
    .replace(/^[ \t]*>[ \t]?/gm, "")
    .replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, "")
    .replace(/^[ \t]*(?:[-*+•]|\d+[.)])[ \t]+/gm, "")
    .trim();
}
// Plain text with every markdown symbol removed (for parsing, lists and labels).
const clean = (s) => prepText(s).replace(/\*+/g, "").replace(/__/g, "").replace(/#/g, "").replace(/[ \t]{2,}/g, " ").trim();
// Strips a leftover "**" / "**:" left in front of a value after its label was matched.
const tidy = (s) => String(s || "").replace(/^\s*\*{1,2}\s*[:–—-]?\s*/, "").trim();

const INLINE_MD = /\*\*(\S(?:[^*\n]*?\S)?)\*\*|\*(\S(?:[^*\n]*?\S)?)\*/g;
const noMarks = (s) => s.replace(/[*#]/g, "").replace(/ {2,}/g, " ");
function appendInline(parent, text) {
  let last = 0;
  for (const m of text.matchAll(INLINE_MD)) {
    if (m.index > last) parent.append(document.createTextNode(noMarks(text.slice(last, m.index))));
    const el = document.createElement(m[1] !== undefined ? "strong" : "em");
    el.textContent = noMarks(m[1] !== undefined ? m[1] : m[2]);
    parent.append(el);
    last = m.index + m[0].length;
  }
  if (last < text.length) parent.append(document.createTextNode(noMarks(text.slice(last))));
}
// One <p> per line; **bold** and *italics* inline; any other symbol is removed. opts.keep keeps existing children.
function renderRich(el, text, opts = {}) {
  if (!opts.keep) el.textContent = "";
  for (const line of prepText(text).split(/\n+/).map((l) => l.trim()).filter(Boolean)) {
    const p = document.createElement("p");
    appendInline(p, line);
    el.append(p);
  }
}

// ---------- Stress Test gate (mirrors the backend guard) ----------
const MIN_DRAFT_WORDS = 20;
const DRAFT_TOO_SHORT = "Write a few sentences in your own words first. The stress test needs your thinking to test.";
const countWords = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;

// Filler guard (the backend runs the same check; this copy only gives faster feedback).
// FILLER-CHECK START (keep identical to backend/index.mjs; scripts/test-filler.mjs compares the two copies)
function looksLikeFiller(s) {
  const w = String(s || "").toLowerCase().match(/[\p{L}\p{N}'’]+/gu) || [];
  if (new Set(w).size < 10) return true;
  const counts = new Map();
  for (const x of w) counts.set(x, (counts.get(x) || 0) + 1);
  if (Math.max(...counts.values()) / w.length > 0.35) return true;
  if (w.length >= 12) {
    const tri = new Set();
    for (let i = 0; i + 2 < w.length; i++) tri.add(w[i] + " " + w[i + 1] + " " + w[i + 2]);
    if (tri.size / (w.length - 2) < 0.6) return true;
  }
  return false;
}
// FILLER-CHECK END
const DRAFT_FILLER =
  "Your draft repeats the same words. Write a few different sentences in your own words so the stress test has your thinking to test.";
const MIN_ANSWER_WORDS = 8;
const ANSWER_TOO_SHORT = "Write at least a sentence in your own words so the coach has your reasoning to check.";
const ctx = () => ({ topic: $("topic").value, audience: $("audience").value, stance: $("stance").value });

// Only these fixed, friendly messages ever reach the UI. Server text, stack traces and IDs are never shown.
const MSG = {
  rate: "Lots of students are using ThinkFirst right now. Please try again in a moment.",
  timeout: "The coach is taking too long to answer. Your text is safe. Please try again.",
  network: "Can't reach ThinkFirst. Check your internet connection. Your text is safe.",
  unavailable: "The coach is unavailable right now. Your text is safe. Please try again.",
  bad: "We couldn't process that request. Try shortening your text, then try again.",
  empty: "The coach returned an empty answer. Please try again.",
  generic: "Something went wrong. Your text is safe. Please try again.",
};
// The backend answers within 24 s (two model attempts), so the browser waits a little longer than that.
const TIMEOUT_MS = 27000;
// A guardrail refusal is not a failure: the same text would be refused again, so no "Try again" button.
const retryUnlessBlocked = (err, fn) => (err && err.blocked ? null : fn);

function friendlyError(msg) {
  const e = new Error(msg);
  e.friendly = true;
  return e;
}
const toMessage = (err) => (err && err.friendly ? err.message : MSG.generic);

async function api(body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let r;
  let data = {};
  try {
    r = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    try { data = (await r.json()) || {}; } catch { data = {}; }
  } catch {
    throw friendlyError(ctrl.signal.aborted ? MSG.timeout : MSG.network);
  } finally {
    clearTimeout(timer);
  }
  if (ctrl.signal.aborted) throw friendlyError(MSG.timeout);
  const serverText = String(data.error || data.message || "");
  if (r.status === 429 || /throttl|too many|rate.?limit|slow down/i.test(serverText)) throw friendlyError(MSG.rate);
  // The only server message ever shown is this exact, known guard text; anything else uses our own wording.
  if (r.status === 400 && serverText === DRAFT_TOO_SHORT) throw friendlyError(DRAFT_TOO_SHORT);
  if (r.status === 400 && serverText === DRAFT_FILLER) throw friendlyError(DRAFT_FILLER);
  if (r.status === 400 && serverText === ANSWER_TOO_SHORT) throw friendlyError(ANSWER_TOO_SHORT);
  // Fixed server wording for over-long input, e.g. "Draft is too long. The limit is 8000 characters."
  if (r.status === 400 && /^[A-Za-z ]{3,20} is too long\. The limit is \d{1,5} characters\.$/.test(serverText)) throw friendlyError(serverText);
  if (r.status === 400 || r.status === 413) throw friendlyError(MSG.bad);
  if (!r.ok) throw friendlyError(MSG.unavailable);
  if (typeof data.text !== "string" || !data.text.trim()) throw friendlyError(MSG.empty);
  // A guardrail message is a normal reply in the chat. In the structured steps (scaffold, stress test, ...)
  // it is shown as a friendly note instead of being parsed as a result.
  if (data.blocked === true && body.action !== "coach") throw Object.assign(friendlyError(data.text), { blocked: true });
  return data.text;
}

// Loading state: swaps the button content for a spinner + label, then restores the original (icons included).
function busy(btn, on, label) {
  if (on) {
    if (!btn._saved) btn._saved = Array.from(btn.childNodes);
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    const s = document.createElement("span");
    s.className = "spin";
    s.setAttribute("aria-hidden", "true");
    btn.replaceChildren(s, document.createTextNode(label));
  } else {
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
    if (btn._saved) btn.replaceChildren(...btn._saved);
    btn._saved = null;
  }
}

function setError(id, msg) { $(id).textContent = msg || ""; }

// Spark is shown on the active step pill (CSS) and hops when the step changes (skipped with reduced motion).
let sparkStep = 0;
function moveSpark(step) {
  if (step === sparkStep) return;
  const spark = document.querySelector('#progress li[data-step="' + step + '"] .i-spark');
  if (spark && sparkStep && !reduceMotion()) {
    spark.classList.remove("hop");
    void spark.getBoundingClientRect(); // restart the animation
    spark.classList.add("hop");
  }
  sparkStep = step;
}

// Confetti for a Strong score only. Never runs with reduced motion or high contrast.
function confetti() {
  if (reduceMotion() || prefs.contrast) return;
  const layer = $("confetti");
  if (!layer) return;
  layer.textContent = "";
  const colours = ["#FFB347", "#CFC6FF", "#CDEFE3", "#3CC8A0", "#FFD95A", "#2B2194"];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement("i");
    p.style.left = Math.round(Math.random() * 100) + "vw";
    p.style.background = colours[i % colours.length];
    p.style.animationDelay = (Math.random() * 0.4).toFixed(2) + "s";
    p.style.setProperty("--dx", Math.round(Math.random() * 160 - 80) + "px");
    p.style.setProperty("--rot", Math.round(Math.random() * 720 + 180) + "deg");
    layer.append(p);
  }
  setTimeout(() => { layer.textContent = ""; }, 2600);
}

// Error box with an optional "Try again" button. role="alert" on the box announces it.
function showError(id, msg, retry) {
  const box = $(id);
  box.textContent = "";
  const t = document.createElement("span");
  t.className = "error-text";
  t.textContent = msg;
  box.append(t);
  if (retry) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn secondary retry";
    b.textContent = "Try again";
    b.addEventListener("click", () => {
      setError(id);
      retry();
    });
    box.append(b);
  }
}

function show(view, opts = {}) {
  for (const v of Object.keys(VIEW_STEP)) $("view-" + v).hidden = v !== view;
  const step = VIEW_STEP[view];
  document.querySelectorAll("#progress li").forEach((li) => {
    const n = Number(li.dataset.step);
    li.classList.toggle("done", n < step);
    li.classList.toggle("current", n === step);
    if (n === step) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  moveSpark(step);
  if (opts.initial) return;
  window.scrollTo({ top: 0, behavior: scrollMode() });
  const h = document.querySelector("#view-" + view + " h2");
  if (h) h.focus({ preventScroll: true });
}

// ---------- parsing model text for display ----------
// Parsing keeps * so bold/italics can be rendered; labels and stray marks are removed with tidy().
function parseScaffold(text) {
  const t = prepText(text);
  const found = PROMPT_LABELS.map((label) => {
    const re = new RegExp(label.replace(/ /g, "\\s+") + "\\s*:?\\s*([^\\n]+)", "i");
    const m = t.match(re);
    return m && tidy(m[1]) ? { label, q: tidy(m[1]) } : null;
  });
  if (found.every(Boolean)) return found;
  // Fallback: first three non-empty lines, stripped of numbering/labels.
  const lines = t.split(/\n+/).map((l) => l.replace(/^\s*\(?\d+[.)]\s*/, "").trim()).filter(Boolean);
  if (!lines.length) return [];
  return lines.slice(0, 3).map((l, i) => {
    const m = clean(l).match(/^([^:]{3,40}):\s*(.+)$/);
    return { label: m ? m[1] : PROMPT_LABELS[i] || "Prompt", q: m ? m[2] : l };
  });
}

function parseStress(text) {
  const t = prepText(text);
  const score = t.match(/Score[^0-9\n]{0,20}(\d{1,2})\s*(?:\/\s*10|out of 10)?\s*\**\s*[-–—:.,]*\s*([^\n]*)/i);
  const steel = t.match(/Steelman Counterargument\s*:?\s*([\s\S]*?)(?=\n[^\n]*Defense Question|$)/i);
  const defense = t.match(/Defense Question\s*:?\s*([\s\S]*)$/i);
  if (!score || !steel || !defense) return null;
  const n = parseInt(score[1], 10);
  if (!(n >= 1 && n <= 10)) return null; // not a valid score -> treated as a parse failure
  return {
    score: n,
    reason: tidy(score[2]),
    steelman: tidy(steel[1].replace(/^\s*\(?\d\)?[.)]?\s*/gm, "")),
    defense: tidy(defense[1]),
  };
}

// ---------- Step 1: topic -> scaffold ----------
$("start-thinking").addEventListener("click", () => {
  $("topic-card").scrollIntoView({ block: "start", behavior: scrollMode() });
  $("topic").focus({ preventScroll: true });
});

$("btn-example").addEventListener("click", () => {
  $("topic").value = EXAMPLE.topic;
  $("audience").value = EXAMPLE.audience;
  $("stance").value = EXAMPLE.stance;
  $("topic").removeAttribute("aria-invalid");
  setError("err-topic");
  $("btn-scaffold").focus();
});

function renderScaffold() {
  const list = $("prompts");
  const reminder = $("prompt-reminder");
  list.textContent = "";
  reminder.textContent = "";
  const items = state.prompts.length ? state.prompts : [{ label: "Your prompts", q: state.scaffold }];
  items.forEach((p, i) => {
    const li = document.createElement("li");
    li.className = "prompt lift";
    const ic = document.createElement("div");
    ic.className = "prompt-icon";
    ic.setAttribute("aria-hidden", "true");
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = String(i + 1);
    ic.append(icon(PROMPT_ICONS[i] || "i-bulb"), n);
    const body = document.createElement("div");
    const h = document.createElement("h3");
    h.textContent = (i + 1) + ". " + p.label;
    const q = document.createElement("div");
    q.className = "rich";
    renderRich(q, p.q); // **bold** / *italics* as DOM nodes, other symbols stripped
    body.append(h, q);
    li.append(ic, body);
    list.append(li);

    const r = document.createElement("li");
    appendInline(r, prepText(p.q).replace(/\n+/g, " "));
    reminder.append(r);
  });

  const chips = $("context-chips");
  chips.textContent = "";
  [["Topic", $("topic").value], ["Audience", $("audience").value]].forEach(([k, v]) => {
    if (!v.trim()) return;
    const c = document.createElement("span");
    c.className = "chip";
    c.textContent = k + ": " + v.trim();
    chips.append(c);
  });
}

function resetForNewTopic() {
  state.history = [];
  state.coachDraft = null;
  state.attempts = [];
  state.defenses = [];
  state.lastResult = null;
  state.pending = null;
  $("messages").textContent = "";
  $("suggestions").hidden = false;
  $("progress-strip").hidden = true;
  $("fix-list").hidden = true;
  $("fix-items").textContent = "";
  resetFollowUps();
}

async function generateScaffold() {
  if (state.scaffolding) return; // no duplicate requests
  setError("err-topic");
  if (!$("topic").value.trim()) {
    setError("err-topic", "Please add a topic so the coach knows what you're thinking about.");
    $("topic").setAttribute("aria-invalid", "true");
    $("topic").focus();
    return;
  }
  $("topic").removeAttribute("aria-invalid");
  state.scaffolding = true;
  const btn = $("btn-scaffold");
  busy(btn, true, "Preparing your questions...");
  $("btn-example").disabled = true;
  try {
    state.scaffold = await api({ action: "scaffold", ...ctx() });
    state.prompts = parseScaffold(state.scaffold);
    // A different topic starts fresh: the old chat, scores and defense answers belong to the old topic.
    const topicNow = $("topic").value.trim();
    if (state.topicUsed && state.topicUsed !== topicNow) resetForNewTopic();
    state.topicUsed = topicNow;
    renderScaffold();
    show("scaffold");
  } catch (err) {
    showError("err-topic", toMessage(err), retryUnlessBlocked(err, generateScaffold));
  }
  busy(btn, false);
  $("btn-example").disabled = false;
  state.scaffolding = false;
}

$("topic-form").addEventListener("submit", (e) => {
  e.preventDefault();
  generateScaffold();
});
$("topic").setAttribute("aria-describedby", "err-topic");

$("back-topic").addEventListener("click", () => show("topic"));
$("to-draft").addEventListener("click", () => { show("draft"); $("draft").focus({ preventScroll: true }); });

// ---------- Step 2: draft ----------
function updateWordCount() {
  const words = countWords($("draft").value);
  $("word-count").textContent = words + (words === 1 ? " word" : " words");
  // Live hint under the count. The coach step stays available with any draft, even an empty one.
  const gate = $("draft-gate");
  const enough = words >= MIN_DRAFT_WORDS;
  const filler = enough && looksLikeFiller($("draft").value);
  const ready = enough && !filler;
  gate.classList.toggle("ready", ready);
  gate.textContent = filler
    ? "Your draft repeats the same words. Add a few different sentences in your own words."
    : ready
    ? "✓ Ready for the Stress Test. You've written " + words + " words."
    : "The Stress Test needs at least " + MIN_DRAFT_WORDS + " words of your own writing (" +
      (MIN_DRAFT_WORDS - words) + " to go). You can talk to the coach any time.";
  if (ready) setError("err-draft");
}
$("draft").addEventListener("input", updateWordCount);
$("draft").setAttribute("aria-describedby", "word-count draft-gate err-draft");
updateWordCount();
$("back-scaffold").addEventListener("click", () => show("scaffold"));
$("to-coach").addEventListener("click", () => {
  if (!$("messages").children.length) addWelcome();
  show("coach");
  $("msg").focus({ preventScroll: true });
});

// ---------- Step 3: coach chat ----------
// Logo mark avatar for coach messages (decorative).
function avatar() {
  const s = document.createElementNS(SVG_NS, "svg");
  s.setAttribute("class", "avatar");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  const u = document.createElementNS(SVG_NS, "use");
  u.setAttribute("href", "#spark-talking");
  s.setAttribute("viewBox", "0 0 120 140");
  s.append(u);
  return s;
}

// Builds <li class="msg ..."> [avatar] <div class="bubble"><span class="who">..</span>..</div></li>
function bubbleRow(cls, whoText) {
  const li = document.createElement("li");
  li.className = "msg " + cls;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  const who = document.createElement("span");
  who.className = "who";
  who.textContent = whoText;
  bubble.append(who);
  if (cls.startsWith("coach")) li.append(avatar());
  li.append(bubble);
  return { li, bubble };
}

function addWelcome() {
  const { li, bubble } = bubbleRow("coach welcome", "Your thinking coach");
  const p = document.createElement("p");
  p.textContent = OPENING;
  bubble.append(p);
  $("messages").append(li);
}

function addMsg(who, text) {
  const { li, bubble } = bubbleRow(who, who === "me" ? "You" : "Coach");
  if (who === "me") {
    bubble.append(document.createTextNode(text)); // the student's own words, shown exactly as typed
  } else {
    bubble.classList.add("rich");
    renderRich(bubble, text, { keep: true }); // coach reply: safe light markdown
  }
  $("messages").append(li);
  li.scrollIntoView({ block: "end", behavior: scrollMode() });
  return li;
}

// Static dots plus visible "Coach is thinking..." text (no animation).
function addTyping() {
  const { li, bubble } = bubbleRow("coach typing", "Coach");
  bubble.querySelector(".who").className = "visually-hidden";
  for (let i = 0; i < 3; i++) {
    const d = document.createElement("span");
    d.className = "dot";
    d.setAttribute("aria-hidden", "true");
    bubble.append(d);
  }
  const t = document.createElement("span");
  t.className = "typing-text";
  t.textContent = "Coach is thinking...";
  bubble.append(t);
  $("messages").append(li);
  li.scrollIntoView({ block: "end", behavior: scrollMode() });
  return li;
}

function autoGrow() {
  const t = $("msg");
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight, 240) + "px";
}

function setChatBusy(on) {
  $("btn-stress").disabled = on;
  document.querySelectorAll(".chip-btn").forEach((b) => (b.disabled = on));
}

async function send() {
  const input = $("msg");
  const btn = $("btn-send");
  const text = input.value.trim();
  if (!text || btn.disabled) return;
  setError("err-coach");
  const mine = addMsg("me", text);
  state.history.push({ role: "user", text });
  input.value = "";
  autoGrow();
  $("suggestions").hidden = true;
  busy(btn, true, "Sending");
  setChatBusy(true);
  const typing = addTyping();
  const draftNow = $("draft").value;
  try {
    const reply = await api({
      action: "coach",
      ...ctx(),
      scaffold: state.scaffold,
      draft: draftNow,
      // The draft at the previous coach message, so the coach can tell what the student changed.
      ...(state.coachDraft != null && { draftBefore: state.coachDraft }),
      messages: state.history,
    });
    typing.remove();
    state.coachDraft = draftNow;
    state.history.push({ role: "assistant", text: reply });
    addMsg("coach", reply);
  } catch (err) {
    typing.remove();
    mine.remove();
    state.history.pop();
    input.value = text;
    autoGrow();
    if (!state.history.length) $("suggestions").hidden = false;
    showError("err-coach", toMessage(err), send);
  }
  busy(btn, false);
  setChatBusy(false);
  input.focus({ preventScroll: true });
}

$("chat-form").addEventListener("submit", (e) => { e.preventDefault(); send(); });
$("msg").addEventListener("input", autoGrow);
$("msg").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
});
$("msg").setAttribute("aria-describedby", "err-coach");
document.querySelectorAll(".chip-btn").forEach((b) => {
  b.addEventListener("click", () => {
    $("msg").value = b.dataset.say;
    send();
  });
});
$("back-draft").addEventListener("click", () => { show("draft"); $("draft").focus({ preventScroll: true }); });

// ---------- Step 4: stress test ----------
// draftWords = words in the draft that was actually sent. A score is saved only if it parsed AND draftWords >= 20.
function renderStress(text, draftWords) {
  const r = parseStress(text);
  if (!r) {
    renderRich($("stress-raw-text"), text); // parse failed: show the text, save nothing
    $("stress-raw").hidden = false;
    return;
  }
  const ring = $("score-ring");
  const band = r.score <= 4 ? "low" : r.score <= 7 ? "mid" : "high";
  const level = band === "low" ? "Early stage" : band === "mid" ? "Developing" : "Strong";
  ring.classList.remove("low", "mid", "high");
  ring.classList.add(band);
  ring.setAttribute("aria-label", "Original Thinking Score " + r.score + " out of 10, " + level);
  $("score-value").textContent = String(r.score);
  $("ring-level").textContent = level;
  $("ring-level").className = "verdict " + band;
  // Spark's face follows the score; the meaning is in the verdict text and the ring's label.
  const face = band === "low" ? "#spark-encouraging" : band === "mid" ? "#spark-proud" : "#spark-cheering";
  $("result-spark-use").setAttribute("href", face);
  if (band === "high") confetti();
  renderRich($("score-reason"), r.reason);
  renderRich($("steelman"), r.steelman);
  renderRich($("defense"), r.defense);
  // Only what the summary needs (never the draft or chat).
  // Snapshot for "Save my session summary" (draft + chat as they were when this test ran).
  const snap = state.pending || { prompts: [], draft: "", chat: [] };
  state.lastResult = {
    date: new Date(),
    score: r.score,
    verdict: level,
    steelman: clean(r.steelman).replace(/\s+/g, " "),
    defense: clean(r.defense).replace(/\s+/g, " "),
    prompts: snap.prompts || [],
    draft: snap.draft,
    chat: snap.chat,
  };
  if (draftWords >= MIN_DRAFT_WORDS) {
    recordScore(r.score);
    recordAttempt(r.score, snap.draft);
  } else {
    $("history-line").textContent = "";
    $("clear-history").hidden = true;
    $("progress-strip").hidden = true;
  }
  resetFollowUps(); // a new test means a new defense question and a possibly changed draft
  ring.style.setProperty("--score", "0");
  $("stress-result").hidden = false;
  if (reduceMotion()) {
    ring.style.setProperty("--score", String(r.score));
  } else {
    // Two frames so the browser paints 0 first, then the CSS transition fills the ring.
    requestAnimationFrame(() => requestAnimationFrame(() => ring.style.setProperty("--score", String(r.score))));
  }
}

// ---------- Score history (localStorage; the app works without it) ----------
const SCORE_KEY = "thinkfirst-scores";
const MAX_SCORES = 50;

// Returns an array of { score, date }, or null if storage is blocked.
function readScores() {
  try {
    const a = JSON.parse(window.localStorage.getItem(SCORE_KEY) || "[]");
    return Array.isArray(a) ? a.filter((x) => x && Number.isInteger(x.score) && x.score >= 1 && x.score <= 10) : [];
  } catch {
    return null;
  }
}

function writeScores(list) {
  try {
    window.localStorage.setItem(SCORE_KEY, JSON.stringify(list.slice(-MAX_SCORES)));
    return true;
  } catch {
    return false;
  }
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

function recordScore(score) {
  const list = readScores();
  const last = list && list.length ? list[list.length - 1] : null;
  const saved = list !== null && writeScores([...list, { score, date: new Date().toISOString() }]);
  renderHistory(last, score, saved);
}

function renderHistory(last, now, saved) {
  const line = $("history-line");
  line.textContent = "";
  $("clear-history").hidden = !saved;
  if (!saved) {
    line.textContent = "Score history isn't available in this browser.";
    return;
  }
  if (!last) {
    line.textContent = "First session recorded";
    return;
  }
  const diff = now - last.score;
  const trend = diff > 0 ? ["up", "Improved", "▲"] : diff < 0 ? ["down", "Lower", "▼"] : ["same", "Same", "="];
  const text = document.createElement("span");
  text.textContent = "Last time: " + last.score + "/10 → Now: " + now + "/10";
  const pill = document.createElement("span");
  pill.className = "trend " + trend[0];
  const sym = document.createElement("span");
  sym.setAttribute("aria-hidden", "true");
  sym.textContent = trend[2];
  pill.append(sym, document.createTextNode(trend[1]));
  line.append(text, pill);
  const when = formatDate(last.date);
  if (when) {
    const w = document.createElement("span");
    w.className = "when";
    w.textContent = "(last: " + when + ")";
    line.append(w);
  }
}

// ---------- Score progress: Before -> After across this session's attempts ----------
// Kept in memory only (cleared by "Start a new session"). Running the test again on an unchanged draft
// updates the latest attempt instead of adding a new one, so re-rolling the score can't fake progress.
const MAX_ATTEMPTS = 10;
const bandOf = (n) => (n <= 4 ? "low" : n <= 7 ? "mid" : "high");
const points = (n) => n + (n === 1 ? " point" : " points");

function recordAttempt(score, draft) {
  const list = state.attempts;
  const last = list[list.length - 1];
  const sameDraft = !!last && last.draft === draft;
  if (sameDraft) last.score = score;
  else list.push({ score, draft });
  if (list.length > MAX_ATTEMPTS) list.splice(1, list.length - MAX_ATTEMPTS); // always keep the first try
  renderProgress(sameDraft);
}

function renderProgress(sameDraft) {
  const list = state.attempts;
  const row = $("ps-row");
  row.textContent = "";
  list.forEach((a, i) => {
    if (i) {
      const arrow = document.createElement("span");
      arrow.className = "ps-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";
      row.append(arrow);
    }
    const item = document.createElement("div");
    item.className = "ps-item";
    const label = document.createElement("span");
    label.className = "ps-label";
    label.textContent = list.length === 1 ? "First try" : i === 0 ? "Before" : i === list.length - 1 ? "After" : "Try " + (i + 1);
    const num = document.createElement("span");
    num.className = "ps-num " + bandOf(a.score);
    num.append(document.createTextNode(String(a.score)));
    const small = document.createElement("small");
    small.textContent = "/10";
    num.append(small);
    item.append(label, num);
    row.append(item);
  });

  const trend = $("ps-trend");
  const text = $("ps-text");
  const diff = list[list.length - 1].score - list[0].score;
  if (list.length === 1) {
    trend.hidden = true;
    text.textContent = sameDraft
      ? "Same draft as your last test, so it counts as the same try. Revise your draft, then test again to see your Before → After."
      : "Revise your draft, then run the Stress Test again to see your Before → After.";
  } else {
    const t = diff > 0 ? ["up", "Improved", "▲"] : diff < 0 ? ["down", "Lower", "▼"] : ["same", "Same", "="];
    trend.hidden = false;
    trend.className = "trend " + t[0];
    trend.textContent = "";
    const sym = document.createElement("span");
    sym.setAttribute("aria-hidden", "true");
    sym.textContent = t[2];
    trend.append(sym, document.createTextNode(t[1]));
    text.textContent = sameDraft
      ? "Same draft as your last test, so this counts as the same try. Revise it to see real progress."
      : diff > 0
      ? "Up " + points(diff) + " since your first try."
      : diff < 0
      ? "Down " + points(-diff) + " since your first try. Read the strongest objection, then try again."
      : "Same score as your first try. Try answering the defense question in your revision.";
  }
  $("progress-strip").hidden = false;
}

$("clear-history").addEventListener("click", () => {
  if (!window.confirm("Clear your saved Stress Test scores on this device?")) return;
  let ok = true;
  try { window.localStorage.removeItem(SCORE_KEY); } catch { ok = false; }
  $("history-line").textContent = ok
    ? "History cleared. Your next Stress Test starts a new record."
    : "Couldn't clear history in this browser.";
  $("clear-history").hidden = true;
  $("h-stress").focus({ preventScroll: true });
});

// ---------- Follow-ups after a Stress Test ----------
// 1) Answer the defense question: the coach judges the student's reasoning and asks a follow-up question.
// 2) Weak spots: sentences in the tested draft that claim something without support, each with a question.
// Both only ask questions. Neither writes or rewrites anything for the student.
function announce(msg) {
  const s = $("fu-status");
  s.textContent = "";
  setTimeout(() => { s.textContent = msg; }, 50); // re-set after a tick so screen readers announce it
}

function updateAnswerState() {
  const n = countWords($("defend-answer").value);
  $("defend-count").textContent = n + (n === 1 ? " word" : " words") + (n < MIN_ANSWER_WORDS ? " (at least " + MIN_ANSWER_WORDS + " needed)" : "");
  $("btn-defend").disabled = n < MIN_ANSWER_WORDS || state.defending;
}

function resetFollowUps() {
  $("defend-answer").value = "";
  $("defend-feedback").textContent = "";
  $("defend-feedback").hidden = true;
  $("weak-result").hidden = true;
  $("weak-note").textContent = "";
  $("weak-draft").textContent = "";
  $("weak-list").textContent = "";
  setError("err-defend");
  setError("err-weak");
  $("fu-status").textContent = "";
  $("fix-list").hidden = true; // the fix list belongs to the previous test; Revise rebuilds it
  updateAnswerState();
}

function parseDefense(text) {
  const t = prepText(text);
  const v = t.match(/Verdict\s*:?\s*(Not yet convincing|Partly convincing|Convincing)\s*[-–—:.,]*\s*([^\n]*)/i);
  const s = t.match(/Strength\s*:?\s*([^\n]+)/i);
  const q = t.match(/Next question\s*:?\s*([\s\S]*)$/i);
  if (!v || !q) return null;
  return { level: v[1].toLowerCase(), why: tidy(v[2]), strength: s ? tidy(s[1]) : "", next: tidy(q[1].replace(/\s*\n+\s*/g, " ")) };
}

function renderDefense(text) {
  const box = $("defend-feedback");
  box.textContent = "";
  const r = parseDefense(text);
  if (!r) {
    const raw = document.createElement("div");
    raw.className = "rich";
    renderRich(raw, text); // could not parse: show the coach's words as they are
    box.append(raw);
    announce("Feedback ready.");
  } else {
    const band = r.level === "convincing" ? "high" : r.level.startsWith("partly") ? "mid" : "low";
    const label = band === "high" ? "Convincing" : band === "mid" ? "Partly convincing" : "Not yet convincing";
    const pill = document.createElement("span");
    pill.className = "fu-pill " + band;
    pill.textContent = label;
    box.append(pill);
    const add = (lead, body) => {
      if (!body) return;
      const p = document.createElement("p");
      if (lead) {
        const b = document.createElement("strong");
        b.textContent = lead + " ";
        p.append(b);
      }
      appendInline(p, body);
      box.append(p);
    };
    add("", r.why);
    if (r.strength && !/^not yet\.?$/i.test(r.strength)) add("What works:", r.strength);
    add("Think about this next:", r.next);
    announce("Feedback ready: " + label + ".");
  }
  box.hidden = false;
}

async function checkAnswer() {
  const answer = $("defend-answer").value;
  const mine = state.lastResult;
  if (state.defending || !mine || countWords(answer) < MIN_ANSWER_WORDS) return;
  setError("err-defend");
  state.defending = true;
  updateAnswerState();
  const btn = $("btn-defend");
  busy(btn, true, "Checking...");
  try {
    const text = await api({ action: "defend", ...ctx(), draft: mine.draft, question: mine.defense, answer });
    if (state.lastResult === mine) {
      // ignore a reply that arrives after a new test or session
      renderDefense(text);
      mine.defenseAnswer = answer.trim();
      mine.defenseFeedback = parseDefense(text);
      // Keep the student's own answer for the next Stress Test (one entry per question, newest last).
      state.defenses = state.defenses.filter((d) => d.question !== mine.defense);
      state.defenses.push({ question: mine.defense, answer: mine.defenseAnswer });
      if (state.defenses.length > MAX_DEFENSES) state.defenses.splice(0, state.defenses.length - MAX_DEFENSES);
    }
  } catch (err) {
    if (state.lastResult === mine) showError("err-defend", toMessage(err), retryUnlessBlocked(err, checkAnswer));
  }
  busy(btn, false);
  state.defending = false;
  updateAnswerState();
}

// Lower-case letters and digits only, with runs of anything else collapsed to one space.
// map[i] is the index in the original text of normalised character i.
function normMap(s) {
  let out = "";
  const map = [];
  let gap = true;
  for (let i = 0; i < s.length; i++) {
    if (/[\p{L}\p{N}]/u.test(s[i])) {
      for (const c of s[i].toLowerCase()) { out += c; map.push(i); }
      gap = false;
    } else if (!gap) {
      out += " ";
      map.push(i);
      gap = true;
    }
  }
  return { out, map };
}

function parseWeak(text) {
  const items = [];
  let cur = null;
  for (const line of String(text || "").replace(/\r/g, "").split("\n")) {
    const s = line.match(/^\W*Sentence\s*\d*\s*:\s*(.+)$/i);
    const q = line.match(/^\W*Question\s*\d*\s*:\s*(.+)$/i);
    if (s) { cur = { sentence: s[1], question: "" }; items.push(cur); }
    else if (q && cur && !cur.question) cur.question = q[1];
  }
  return items.filter((it) => it.question.trim());
}

function renderWeak(text, draft) {
  const items = parseWeak(text);
  const { out, map } = normMap(draft);
  const spots = [];
  for (const it of items) {
    const needle = normMap(it.sentence).out.trim();
    const at = needle.length >= 12 ? out.indexOf(needle) : -1;
    if (at < 0) continue;
    const after = out[at + needle.length];
    if ((at > 0 && out[at - 1] !== " ") || (after !== undefined && after !== " ")) continue; // whole words only
    const start = map[at];
    let end = map[at + needle.length - 1] + 1;
    while (end < draft.length && /[.!?…"'”’)\]]/.test(draft[end])) end++;
    if (spots.some((s) => start < s.end && end > s.start)) continue;
    spots.push({ start, end, question: it.question });
  }
  spots.sort((a, b) => a.start - b.start);

  const note = $("weak-note");
  const box = $("weak-draft");
  const list = $("weak-list");
  box.textContent = "";
  list.textContent = "";
  if (!spots.length) {
    note.textContent = items.length
      ? "We couldn't pinpoint a specific sentence this time. Try again, or test your reasoning against the strongest objection above."
      : "No clearly unsupported claims found. That doesn't mean the draft is perfect, so test it against the strongest objection above.";
  } else {
    note.textContent = spots.length === 1 ? "1 weak spot found." : spots.length + " weak spots found.";
    let pos = 0;
    spots.forEach((s, i) => {
      const sentence = draft.slice(s.start, s.end);
      box.append(document.createTextNode(draft.slice(pos, s.start)));
      const mark = document.createElement("mark");
      mark.className = "weak";
      const sr = document.createElement("span");
      sr.className = "visually-hidden";
      sr.textContent = "Weak spot " + (i + 1) + ": ";
      const badge = document.createElement("span");
      badge.className = "ws-n";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = String(i + 1);
      mark.append(sr, document.createTextNode(sentence), badge);
      box.append(mark);
      pos = s.end;

      const li = document.createElement("li");
      const quote = document.createElement("p");
      quote.className = "wsent";
      quote.textContent = "“" + sentence + "”";
      const q = document.createElement("p");
      q.className = "wq";
      appendInline(q, tidy(s.question));
      li.append(quote, q);
      list.append(li);
    });
    box.append(document.createTextNode(draft.slice(pos)));
  }
  $("weak-result").hidden = false;
  announce(note.textContent);
  return spots.map((s) => ({ sentence: draft.slice(s.start, s.end), question: tidy(s.question) }));
}

async function showWeak() {
  const mine = state.lastResult;
  if (state.weaking || !mine) return;
  setError("err-weak");
  state.weaking = true;
  const btn = $("btn-weak");
  busy(btn, true, "Looking for weak spots...");
  try {
    const text = await api({ action: "weakspots", ...ctx(), draft: mine.draft });
    if (state.lastResult === mine) mine.weakItems = renderWeak(text, mine.draft);
  } catch (err) {
    if (state.lastResult === mine) showError("err-weak", toMessage(err), retryUnlessBlocked(err, showWeak));
  }
  busy(btn, false);
  state.weaking = false;
}

$("defend-answer").addEventListener("input", updateAnswerState);
$("btn-defend").addEventListener("click", checkAnswer);
$("btn-weak").addEventListener("click", showWeak);
updateAnswerState();

// ---------- Save my session summary: .txt, Word (.doc) or PDF (print dialog). ----------
// Built entirely in the browser and saved only to the student's own device (nothing extra is sent anywhere).
// Includes: date, topic, score + verdict, steelman, defense question, the draft that was tested, and the
// Socratic coach conversation (if the student used it) - all as they were when the Stress Test ran.
const TOPIC_MAX = 300; // same limit as the Topic field (maxlength) and the backend
const SUMMARY_TITLE = "ThinkFirst session summary";

const DEFENSE_LABELS = { convincing: "Convincing", "partly convincing": "Partly convincing", "not yet convincing": "Not yet convincing" };

function buildSummary() {
  const r = state.lastResult;
  if (!r) return null;
  const topic = $("topic").value.replace(/\s+/g, " ").trim().slice(0, TOPIC_MAX) || "(not given)";
  let date;
  try { date = r.date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }); }
  catch { date = r.date.toISOString().slice(0, 10); }
  return {
    fields: [
      ["Date", date],
      ["Topic", topic],
      ["Original thinking score", r.score + "/10 (" + r.verdict + ")"],
      ["Strongest objection", r.steelman],
      ["Defense question I was asked", r.defense],
      ...(state.attempts.length > 1
        ? [["Score progress this session", state.attempts.map((a) => a.score + "/10").join(" → ")]]
        : []),
      ...state.defenses.map((d, i) => [
        "My defense " + (i + 1),
        "Question: " + d.question + "\nMy answer: " + d.answer,
      ]),
      ...(r.defenseFeedback ? [["Coach's verdict on my answer", DEFENSE_LABELS[r.defenseFeedback.level] || r.defenseFeedback.level]] : []),
      ...(r.weakItems || []).map((w, i) => ["Weak spot " + (i + 1), "“" + w.sentence + "” " + w.question]),
    ],
    prompts: r.prompts, // [{ label, q }] - the Thinking Scaffold questions
    draft: r.draft,
    chat: r.chat, // [{ who: "You" | "Coach", text }]
  };
}

const toLines = (s) => String(s || "").replace(/\r\n?/g, "\n").split("\n");

// Adds text to a DOM node, turning line breaks into <br> (no innerHTML).
function appendLines(parent, text) {
  toLines(text).forEach((line, i) => {
    if (i) parent.append(document.createElement("br"));
    parent.append(document.createTextNode(line));
  });
}

function fileBase() {
  const d = state.lastResult ? state.lastResult.date : new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return "thinkfirst-summary-" + d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

// Escapes text before it goes into the Word file, so a topic can never become markup.
const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function downloadFile(name, type, content) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function saveTxt() {
  const s = buildSummary();
  if (!s) return null;
  const name = fileBase() + ".txt";
  const out = [SUMMARY_TITLE, ...s.fields.map(([k, v]) => k + ": " + v)];
  if (s.prompts.length) {
    out.push("", "Thinking questions", "------------------");
    s.prompts.forEach((p, i) => out.push(...toLines((i + 1) + ". " + p.label + ": " + p.q)));
  }
  out.push("", "My draft", "--------", ...toLines(s.draft));
  if (s.chat.length) {
    out.push("", "Thinking coach conversation", "---------------------------");
    s.chat.forEach((m, i) => {
      if (i) out.push("");
      out.push(...toLines(m.who + ": " + m.text));
    });
  }
  // UTF-8 BOM + Windows line endings so Notepad shows it correctly.
  downloadFile(name, "text/plain;charset=utf-8", "\ufeff" + out.join("\r\n") + "\r\n");
  return "Saved " + name;
}

function saveDoc() {
  const s = buildSummary();
  if (!s) return null;
  const name = fileBase() + ".doc";
  // Every piece of text is escaped first; line breaks become <br>.
  const esc = (t) => toLines(t).map(escapeHtml).join("<br>");
  let body =
    "<h1>" + escapeHtml(SUMMARY_TITLE) + "</h1>" +
    s.fields.map(([k, v]) => "<p><b>" + escapeHtml(k) + ":</b> " + esc(v) + "</p>").join("") +
    (s.prompts.length
      ? "<h2>Thinking questions</h2>" +
        s.prompts.map((p, i) => "<p><b>" + (i + 1) + ". " + escapeHtml(p.label) + ":</b> " + esc(p.q) + "</p>").join("")
      : "") +
    "<h2>My draft</h2><p>" + esc(s.draft) + "</p>";
  if (s.chat.length) {
    body += "<h2>Thinking coach conversation</h2>" +
      s.chat.map((m) => "<p><b>" + escapeHtml(m.who) + ":</b> " + esc(m.text) + "</p>").join("");
  }
  const html =
    "\ufeff<html xmlns:o=\"urn:schemas-microsoft-com:office:office\" xmlns:w=\"urn:schemas-microsoft-com:office:word\">" +
    "<head><meta charset=\"utf-8\"><title>" + escapeHtml(SUMMARY_TITLE) + "</title>" +
    "<style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.4}h1{font-size:18pt}h2{font-size:14pt;margin-top:18pt}</style>" +
    "</head><body>" + body + "</body></html>";
  downloadFile(name, "application/msword", html);
  return "Saved " + name;
}

function savePdf() {
  const s = buildSummary();
  if (!s) return null;
  // Build the print-only section with DOM nodes (textContent / <br>), then open the print dialog.
  const box = $("print-summary");
  box.textContent = "";
  const add = (tag, text) => { const el = document.createElement(tag); el.textContent = text; box.append(el); return el; };
  const labelled = (label, text) => {
    const p = document.createElement("p");
    const b = document.createElement("strong");
    b.textContent = label + ": ";
    p.append(b);
    appendLines(p, text);
    box.append(p);
  };
  add("h1", SUMMARY_TITLE);
  s.fields.forEach(([k, v]) => labelled(k, v));
  if (s.prompts.length) {
    add("h2", "Thinking questions");
    s.prompts.forEach((p, i) => labelled((i + 1) + ". " + p.label, p.q));
  }
  add("h2", "My draft");
  const d = document.createElement("p");
  appendLines(d, s.draft);
  box.append(d);
  if (s.chat.length) {
    add("h2", "Thinking coach conversation");
    s.chat.forEach((m) => labelled(m.who, m.text));
  }
  // The document title becomes the suggested PDF file name.
  const oldTitle = document.title;
  const restore = () => { document.title = oldTitle; };
  document.title = fileBase();
  window.addEventListener("afterprint", restore, { once: true });
  setTimeout(restore, 60000);
  window.print();
  return "Print dialog opened. Choose \"Save as PDF\" as the printer to save your summary.";
}

let saveStatusTimer = 0;
function setSaveStatus(msg) {
  const s = $("save-status");
  clearTimeout(saveStatusTimer);
  s.textContent = "";
  // Re-set after a tick so screen readers announce it again on repeated clicks.
  setTimeout(() => { s.textContent = msg; }, 50);
  saveStatusTimer = setTimeout(() => { s.textContent = ""; }, 8000);
}

[["save-txt", saveTxt], ["save-doc", saveDoc], ["save-pdf", savePdf]].forEach(([id, fn]) => {
  $(id).addEventListener("click", () => {
    let msg;
    try { msg = fn(); } catch { msg = "Couldn't save in this browser. Please try again."; }
    if (msg) setSaveStatus(msg);
    $(id).focus({ preventScroll: true });
  });
});

const STRESS_LOCK = ["revise", "back-coach", "new-session"];

// Gate: under 20 words -> friendly message on the draft screen, focus the draft, never go to step 4.
function blockShortDraft(msg = DRAFT_TOO_SHORT) {
  show("draft");
  showError("err-draft", msg);
  $("draft").focus({ preventScroll: true });
  $("draft").scrollIntoView({ block: "center", behavior: scrollMode() });
}

async function runStress() {
  if (state.stressing) return;
  const draft = $("draft").value;
  const draftWords = countWords(draft);
  if (draftWords < MIN_DRAFT_WORDS) {
    blockShortDraft();
    return;
  }
  if (looksLikeFiller(draft)) {
    blockShortDraft(DRAFT_FILLER);
    return;
  }
  state.stressing = true;
  state.lastResult = null;
  $("fix-list").hidden = true; // the fix list belongs to the previous test; Revise rebuilds it from the new one
  $("save-status").textContent = "";
  show("stress");
  setError("err-stress");
  $("stress-result").hidden = true;
  $("stress-raw").hidden = true;
  $("stress-loading").hidden = false;
  STRESS_LOCK.forEach((id) => ($(id).disabled = true));
  busy($("rerun"), true, "Testing...");
  try {
    // Snapshot of the exact draft and coach conversation being tested (used only for the saved summary).
    state.pending = {
      prompts: state.prompts.length
        ? state.prompts.map((p) => ({ label: clean(p.label), q: clean(p.q).replace(/\s+/g, " ") }))
        : state.scaffold ? [{ label: "Prompts", q: clean(state.scaffold) }] : [],
      draft: draft.trim(),
      chat: state.history.map((m) => ({ who: m.role === "user" ? "You" : "Coach", text: m.role === "user" ? m.text : clean(m.text) })),
    };
    const text = await api({ action: "stress", ...ctx(), draft, messages: stressMessages() });
    renderStress(text, draftWords);
  } catch (err) {
    // If the server guard fired anyway, handle it exactly like the client gate (no score is saved).
    if (err && err.friendly && (err.message === DRAFT_TOO_SHORT || err.message === DRAFT_FILLER)) {
      $("stress-loading").hidden = true;
      busy($("rerun"), false);
      STRESS_LOCK.forEach((id) => ($(id).disabled = false));
      state.stressing = false;
      blockShortDraft(err.message);
      return;
    }
    showError("err-stress", toMessage(err), retryUnlessBlocked(err, runStress));
  }
  $("stress-loading").hidden = true;
  busy($("rerun"), false);
  STRESS_LOCK.forEach((id) => ($(id).disabled = false));
  state.stressing = false;
  $("h-stress").focus({ preventScroll: true });
}

$("btn-stress").addEventListener("click", runStress);
$("rerun").addEventListener("click", runStress);
$("fix-retest").addEventListener("click", runStress);
$("back-coach").addEventListener("click", () => { show("coach"); $("msg").focus({ preventScroll: true }); });
$("revise").addEventListener("click", () => {
  renderFixList();
  show("draft");
  $("draft").focus({ preventScroll: true });
});

// ---------- Fix list on the draft screen ----------
// Only questions and the student's own sentences: never a verdict reason, a rewrite or any other model text.
function renderFixList() {
  const r = state.lastResult;
  const box = $("fix-list");
  const list = $("fix-items");
  list.textContent = "";
  if (!r) {
    box.hidden = true;
    return;
  }
  const item = (lead, body, quote) => {
    const li = document.createElement("li");
    const b = document.createElement("strong");
    b.textContent = lead + " ";
    li.append(b);
    if (quote) {
      const q = document.createElement("span");
      q.className = "wsent";
      q.textContent = "“" + quote + "” ";
      li.append(q);
    }
    appendInline(li, body);
    list.append(li);
  };
  if (r.defense) item("Defense question:", r.defense);
  if (r.defenseFeedback && r.defenseFeedback.next) item("Coach's follow-up:", r.defenseFeedback.next);
  (r.weakItems || []).forEach((w, i) => item("Weak spot " + (i + 1) + ":", w.question, w.sentence));
  box.hidden = !list.children.length;
}

// The student's own defense answers, added after the coach chat as their words (never the coach's reply).
function stressMessages() {
  const extra = state.defenses.map((d) => ({
    role: "user",
    text: ("My answer to the defense question \"" + d.question + "\": " + d.answer).slice(0, 2000),
  }));
  return [...state.history, ...extra];
}

// ---------- Start a new session ----------
$("new-session").addEventListener("click", () => {
  const hasWork = $("draft").value.trim() || state.history.length;
  if (hasWork && !window.confirm("Start a new session? Your current draft and chat will be cleared.")) return;
  state.scaffold = "";
  state.prompts = [];
  state.history = [];
  state.coachDraft = null;
  state.topicUsed = "";
  state.attempts = [];
  state.defenses = [];
  state.lastResult = null;
  state.pending = null;
  $("progress-strip").hidden = true;
  $("fix-list").hidden = true;
  $("fix-items").textContent = "";
  resetFollowUps();
  $("save-status").textContent = "";
  $("print-summary").textContent = "";
  ["topic", "audience", "stance", "draft", "msg"].forEach((id) => ($(id).value = ""));
  ["err-topic", "err-coach", "err-stress", "err-draft"].forEach((id) => setError(id));
  $("topic").removeAttribute("aria-invalid");
  $("messages").textContent = "";
  $("prompts").textContent = "";
  $("prompt-reminder").textContent = "";
  $("context-chips").textContent = "";
  $("suggestions").hidden = false;
  $("stress-result").hidden = true;
  $("stress-raw").hidden = true;
  updateWordCount();
  autoGrow();
  show("topic");
  $("topic").focus({ preventScroll: true });
});

show("topic", { initial: true });
