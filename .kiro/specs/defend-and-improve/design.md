# Defend and Improve: design

## Overview

Front-end only (`frontend/index.html`, `frontend/app.js`, `frontend/style.css`). The backend actions `stress`, `defend` and `weakspots`, the prompts and the guardrail stay as they are (R6.2). Everything new is kept in the browser's session state, as today.

## State (app.js)

`state.lastResult` gains three fields, reset whenever a new Stress Test result arrives (`resetFollowUps`):

| Field | Set by | Holds |
|---|---|---|
| `defenseAnswer` | `checkAnswer()` after a successful reply | the student's answer text |
| `defenseFeedback` | `checkAnswer()` | `{ level, next }` from `parseDefense()` (or null) |
| `weakItems` | `renderWeak()` | `[{ sentence, question }]` actually highlighted |

A session-level `state.defenses` list keeps `{ question, answer }` pairs the student has written, so a later re-test can include them (R3).

## R1. Numbered steps

- In `index.html`, the two follow-up cards get step numbers in their titles ("1 · Defend your answer", "2 · Find weak spots"), and a third card "3 · Revise and re-test" holds the existing `#revise` button (moved from the bottom action row) with one line of help text. `#rerun` stays in the action row as "Run again".
- CSS: a small numbered badge on each step title (re-uses existing pill styles).

## R2. Fix list on the draft screen

- New `<aside id="fix-list" hidden>` above the draft textarea in the Draft view, titled "Your fix list".
- `renderFixList()` builds it with DOM nodes (textContent only, no innerHTML) from `state.lastResult`: the defense question; the follow-up question from `defenseFeedback.next`; each weak-spot sentence (quoted, the student's own words) with its question.
- Called when `#revise` is clicked. Hidden by `new-session` and when `state.lastResult` is null.
- It never shows model text other than questions (R2.2): the verdict reason is not shown there.

## R3. Defense included in the re-test

- In `runStress()`, the `messages` sent are `state.history` plus, for each pair in `state.defenses`, a user turn: `"My answer to the defense question \"<question>\": <answer>"`. Only the student's words are sent as user turns; the coach's defense reply is not sent (R3.2).
- The backend's `cleanHistory()` already merges consecutive user turns and limits history length and size, and the input-length checks still apply (each message ≤ 2,000 characters; the defense answer is already limited to 2,000 by the textarea).
- The snapshot for the saved summary keeps the chat as before.

## R4. Honest progress

No change: `recordAttempt()` already treats an unchanged draft as the same try.

## R5. Thinking record

- `buildSummary()` adds fields: "Score progress this session" (attempt scores joined with " → "), "My answer to the defense question" and "Coach's verdict" (when present), and a "Weak spots I was asked about" list (sentence + question).
- `saveTxt`, `saveDoc`, `savePdf` render the new parts with the same escaping helpers as today.

## Testing

- `build/ui-test.cjs` (mock server + Puppeteer): extend with the full loop: stress → defend → weak spots → revise (fix list visible with the right items) → edit → re-test (request body contains the defense answer as a user message; Before → After shows two attempts) → saved .txt contains the progress line and the defense answer.
- Existing `node scripts/test-filler.mjs`, `build/backend-test.mjs`, `build/guard-test.mjs` must still pass.
- After deploy: run the demo loop on the live app with 3 drafts and record the scores in `docs/improvement-measure.md`.

## Risks

- Re-test score could go down. That is honest and is shown as "Lower"; the demo uses a prepared weak draft where a real revision addresses the steelman.
- The extra user turn could push long chats over the history limit; `cleanHistory()` keeps the last 20 turns, and the defense turns are added last so they are kept.
