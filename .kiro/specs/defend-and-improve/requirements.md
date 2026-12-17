# Defend and Improve: requirements

Team She++ · ThinkFirst · Day 2 improvement · written Thu 17 Dec 2026

## One-page plan

**Problem.** In Round 1, ThinkFirst stopped at a score. A student saw "4/10", a counterargument and a defense question, and then had nowhere to go: the app told them their thinking was weak but gave them no guided way to fix it. Research on AI and learning points the same way: students who lean on AI without guardrails learn less once the AI is gone ([Bastani et al., PNAS 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/)), and passive AI help encourages "metacognitive laziness" ([Fan et al., BJET 2024](https://arxiv.org/abs/2412.09315)).

**User.** A Malaysian secondary or university student writing an argument essay. Example person: a Year 1 degree student who tested the live app on 17 Dec (no name kept): first Stress Test 4/10, then defended, found weak spots, revised and re-tested to 5/10 (`finale/user-test/summary.md`, tester D).

**What will change.** After the Stress Test, the student follows one guided loop on one screen:
1. **Defend**: answer the defense question; ThinkFirst judges the reasoning (Convincing / Partly / Not yet) and asks one follow-up.
2. **Find weak spots**: see the unsupported sentences in their own draft, each with one question.
3. **Revise and re-test**: go back to the draft *with their fix list beside it*, revise in their own words, run the Stress Test again, and see Before → After.
They can save a thinking record (score progress, defense answer and verdict, draft) to show a teacher.

**How we will show it (live demo).** Topic → draft (weak, prepared) → Stress Test 4/10 → answer the defense question → see the verdict → show weak spots → Revise (fix list visible) → change two sentences → re-test → Before 4 → After 6 → save the thinking record.

**Done when.** The loop above runs live from start to end on the deployed app; the three typical uses (scaffold, coach, Stress Test) still work; the guardrail, input checks and AI notice still work.

## Requirements

### R1. Guided steps after the Stress Test
- R1.1 WHEN a Stress Test result is shown THEN the follow-ups SHALL be labelled as numbered steps: "1 Defend your answer", "2 Find weak spots", "3 Revise and re-test".
- R1.2 The "Revise my draft" action SHALL be part of step 3 and be the main button of that step.

### R2. Fix list beside the draft
- R2.1 WHEN the student goes from the Stress Test to revise THEN the draft screen SHALL show a "Your fix list" panel with: the defense question, the coach's follow-up question (if the student defended), and each weak-spot sentence with its question (if the student asked for weak spots).
- R2.2 The fix list SHALL only contain questions and the student's own sentences. It SHALL NOT contain any rewritten text.
- R2.3 The fix list SHALL be hidden on a new session and when there is no Stress Test result yet.

### R3. The defense counts in the re-test
- R3.1 WHEN the student has defended their answer and then re-runs the Stress Test THEN the request SHALL include the defense question and the student's answer as part of the conversation, so the examiner can credit revised reasoning (the Stress Test prompt already treats the conversation as evidence of revision only).
- R3.2 The coach's reply to the defense SHALL NOT be sent as the student's work.

### R4. Before → After stays honest
- R4.1 The existing rule SHALL stay: re-running on an unchanged draft updates the same attempt and does not count as progress.

### R5. Thinking record for a teacher
- R5.1 The saved summary (.txt, .doc, PDF) SHALL include: score progress this session (for example "4 → 6"), the defense question, the student's answer and the verdict, and the weak-spot questions, in addition to what it holds today.
- R5.2 The record SHALL be built in the browser and saved only to the student's device.

### R6. Nothing else breaks
- R6.1 Scaffold, coach, Stress Test, guardrail blocks, input-length checks, the AI notice and the existing tests SHALL keep working.
- R6.2 No new backend action, model or guardrail change is needed.

## Measure (before and after)

- **Before (Round 1 app, commit `b387def`):** after a Stress Test the student had no in-app way to answer the defense question, find weak sentences or see progress: 0 of the 3 steps existed.
- **After:** all 3 steps run in one loop; on our 3 test drafts we record the score before and after one revision made only with the app's questions (results in `docs/improvement-measure.md`).
- **Real users (if time allows):** students try the live loop and send their Before → After; we report how many raised their score.

## History note

Parts of this loop (the defense check, weak spots and the Before → After strip) were first built on Day 1 of the hackathon (16 Dec, commit `5040201`). This spec covers joining them into one guided loop, carrying the fix list to the draft, counting the defense in the re-test, and the teacher record, done on 17 Dec.
