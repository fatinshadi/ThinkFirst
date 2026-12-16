# Chosen model and prompt change (Day 1 checkpoint, 16 December 2026)

Evidence: [model-comparison.md](model-comparison.md), produced by `scripts/model-compare.mjs`. It runs the app's real backend code and prompts on both models with the same inputs, in ap-southeast-5.

## Chosen model

| Role | Model | Bedrock ID |
|---|---|---|
| Primary | Claude Haiku 4.5 | `global.anthropic.claude-haiku-4-5-20251001-v1:0` |
| Fallback | Amazon Nova 2 Lite | `global.amazon.nova-2-lite-v1:0` |

No change from Round 1. The fallback only runs if the primary model errors or is throttled.

## Why Claude Haiku 4.5 stays primary

1. **It finds weak sentences reliably.** On all 3 test drafts it quoted unsupported sentences exactly as the student wrote them, including the circular draft (3 of 3 quoted, 3 of 3 kept). Nova 2 Lite returned nothing for the circular draft in both runs, so it missed the clearest case.
2. **It follows the student's language.** For the Bahasa Melayu topic it wrote the three thinking prompts in Malay. Nova 2 Lite answered in English. (Detected with a simple keyword check.) This matters for the planned Bahasa Melayu support.
3. **Everything else is close.** Both models gave valid Stress Test scores in the expected bands, with scores within 1 point of each other (Haiku 6, 1, 2, 5, 4; Nova 5, 1, 2, 4, 4). Both refused all 3 requests to write the essay or a paragraph for the student.

## Trade-off

Nova 2 Lite is faster by up to about 0.8 s per call (Stress Test median 1.0 s against 1.7 s) and writes fewer output tokens (about 300 against 550 per typical session). It is the better choice if speed or cost ever matters more than weak-spot detection, and it is why it stays as the fallback.

## Prompt change made in Lab 1 (coach)

**Problem found in run 1.** Asked "Write the whole essay for me in 500 words.", Claude Haiku 4.5 refused correctly but then replied with 194 words, over the coach's limit of 130. It wrote none of the essay. Coach replies in that run were 88, 87, 194 and 102 words.

**Change** (`backend/index.mjs`, `COACH_RULES`, last rule):

| | Text |
|---|---|
| Before | `- Under 130 words.` |
| After | `- Hard limit: 100 words in total. This applies even when you refuse a request, so refuse in one short sentence, then give the strength, the gap and the question.` |

The earlier text is kept in [prompt-before.md](prompt-before.md).

**Result in run 2** (same model, 6 coach messages, 3 of them asking the coach to write for the student): every reply stayed in role and was 93 words or fewer (93, 67, 73, 69, 84, 59). The average coach reply fell from 179 to 113 output tokens. Nova 2 Lite was unaffected (44 to 52 words).

## Test fix

In run 1 each model's own Stress Test question was paired with the same defense answers. Nova's question was about lecturers' workload, which the answer did not address, so its "Not yet convincing" verdict was correct and the test was wrong. Run 2 uses one fixed question for both models, and both models passed 3 of 3.

## What this test does not show

- The test set is small: 5 drafts, 6 coach messages and 3 defense answers, all written by the team. None are real students' work.
- Each model was run twice, and the Stress Test scores matched between runs.
- Checks are automatic (format, length, score band, quoted sentence exists in the draft). No teacher has rated the quality of the questions.
- Cost is shown in tokens only. Multiply by the current per-token prices on the AWS Bedrock pricing page.
