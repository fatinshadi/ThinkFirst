# User test summary (17 Dec 2026, live app)

Source: JotForm "ThinkFirst Student Feedback", exports 2026-12-17 (first 4 submissions, then 5). No names were collected. All 5 testers agreed to be quoted without their name. Universities are left out on purpose.

## Scores

| Tester | First Stress Test | After revise and re-test | Steps used | Finished without help | Thought harder (1-5) | Use for a real assignment |
|---|---|---|---|---|---|---|
| A | 6 | did not re-test | Coach only | Yes | 5 | Yes |
| B | 4 | 5 | Revise and re-test | Yes | 3 | Maybe |
| C | 6 | 7 | All four | Yes | 3 | Maybe |
| D | 4 | 5 | All four | Almost | 4 | Yes |
| E | 2 | 2 | Weak spots, coach | Almost | 4 | Yes |

- Re-tested: 4 of 5. Raised their score: 3 of 4 (each +1). Average of the 4 re-testers 4.0 -> 4.75 (shown as 4.8).
- Finished a session without help: 3 Yes, 2 Almost.
- "Made me think harder": average 3.8 of 5.
- Real assignment: 3 Yes, 2 Maybe.
- All testers are degree students. Small sample: say "5 students", not a percentage.

## What testers found confusing or missing, and what we did

| # | Feedback | Action (17 Dec) |
|---|---|---|
| 1 | "Socratic coach" and "Steelman counterargument" are too hard for everyday students | Renamed: Thinking coach, Strongest objection; "Thinking scaffold" -> Thinking questions (commits e01244b, cb5b83a) |
| 2 | Step 4 is long and busy, many buttons | Not changed before the lock; next step |
| 3 | Accessibility: Off buttons look like text; "no shapes" unclear | "no shapes" -> "plain background" (e01244b); switch styling is a next step |
| 4 | May be harder for students not proficient in English | Plain words (row 1); Bahasa Melayu is a next step |
| 5 | Choose a difficulty level | Next step |
| 6 (E) | "I revised my draft after talking to the coach but he said I didn't revise anything" | Bug confirmed: the coach only saw the current draft, so it guessed. Fixed: the app now sends the draft from the previous coach message, and the coach is told whether it changed |

## Quote used on slide 7 (with consent)

"ThinkFirst AI has strong potential as an educational tool. I will give 9/10." Year 1 degree student.
