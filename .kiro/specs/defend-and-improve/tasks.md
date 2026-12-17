# Defend and Improve: tasks

- [ ] 1. (merged into task 8) Record the BEFORE measure on the live app: 3 test drafts, Stress Test score, and note which of the 3 loop steps the Round 1 app offered (R measure)
- [x] 2. Numbered steps on the Stress Test screen (R1)
  - [x] 2.1 Step numbers on the Defend and Weak spots cards
  - [x] 2.2 New "3 · Revise and re-test" card holding the Revise button
- [x] 3. Keep what the student did (state.lastResult.defenseAnswer, defenseFeedback, weakItems; state.defenses)
- [x] 4. Fix list panel on the draft screen, built from questions and the student's own sentences only (R2)
- [x] 5. Include the student's defense answers as user turns in the re-test request (R3)
- [x] 6. Thinking record: progress line, defense answer and verdict, weak-spot questions in .txt, .doc and PDF (R5)
- [x] 7. Tests: extend build/ui-test.cjs for the full loop; re-run filler, backend and guard tests (R6)
- [ ] 8. Deploy, then run the loop on the live app with the 3 drafts and write docs/improvement-measure.md (AFTER)
- [ ] 9. Update docs/evidence.md (O3 spec link) and README

Built 17 Dec, commit d68abcb. build/ui-test.cjs: 46 checks pass (full loop: steps, fix list, re-test with the defense answer, thinking record, new session). Filler and backend tests pass.
