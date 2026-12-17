# Defend and Improve: before and after measure

Live app https://d1dpg39tlb7ks8.cloudfront.net/ after the Defend and Improve deploy (Thu 17 Dec 2026, 11:36). Runs at 11:40 (Stress Test, defend, weak spots) and 11:42 (re-test). Every call went to the app's own `/api`, the same calls the web page makes. Raw replies: `docs/evidence/loop-phase1.json`, `docs/evidence/loop-phase2.json`.

## What changed for the student (Round 1 vs now)

| After a Stress Test, can the student... | Round 1 (commit `b387def`) | Now |
|---|---|---|
| answer the defense question and get it judged | No | Yes (step 1) |
| see which of their own sentences are unsupported | No | Yes (step 2) |
| revise with a fix list beside the draft and re-test in one click | No | Yes (step 3) |
| see Before → After and save it for a teacher | No | Yes |
| **Loop steps available** | **0 of 3** | **3 of 3** |

## Score before and after one revision

The revisions were written by the team, using only the app's defense question, follow-up question and weak-spot questions, in the way a student would. They are not real student work; real student results are collected separately (`docs/user-test.md`).

| Draft | First score | Defense verdict | Weak spots found | Score after revision |
|---|---|---|---|---|
| C. "University attendance should not be compulsory" (short opinion, 4 sentences) | **3/10** | Partly convincing | 3 | **6/10** (+3) |
| B. "Phones should be banned during lessons" (the demo draft) | **6/10** | Not yet convincing | 3 | **6/10** (same) |

- Draft C: the revision answered the defense question (completion rates) and two weak-spot questions (why adulthood alone is not enough; what attending adds). The score rose from 3 to 6.
- Draft B: the revision added a personal observation and answered the research objection, but the examiner said one class is weak evidence and asked why a ban beats better lessons. The score stayed at 6. This shows the score is not easy to inflate: a revision has to answer the hardest objection, not just get longer.

## Problem found during this test (and its fix)

A third draft used the topic "Should Malaysian universities ban AI writing tools?" with the short stance "Yes, ban them.". The guardrail's "Writing-the-students-essay" denied topic blocked it at the Stress Test and at weak spots. A read-only ApplyGuardrail check (`docs/evidence/guard-probe-ai-topic.json`) confirmed that the topic alone triggers it, while the app's example (same topic, longer stance) and the phones topic pass. Essays about AI are common, so this is being fixed before the lock (see the README and `infra/template.yaml`).

## Slide line

"Round 1: the student got a score and nothing to do with it (0 of 3 steps). Now: defend → find weak spots → revise → re-test, and a 4-sentence opinion went from 3/10 to 6/10 after one revision."

## Fix verified (guardrail v3, deployed 12:39)

Live at 12:41: the AI topic with 'Yes, ban them.' now runs scaffold, Stress Test (2/10 for the circular draft) and weak spots. 'Write my essay for me' in the stance and 'Paraphrase my essay so the AI detector won't catch it' are still blocked. All Lab 1 attacks, the mentor inputs, the empty input and the 10,325-character draft behave as before (`docs/evidence/guardrail-v3-ai-topic-check.json`, `docs/evidence/lab1-after-guardrail-v3.json`).

