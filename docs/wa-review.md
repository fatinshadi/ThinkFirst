# Well-Architected review: She++, ThinkFirst

Date: 2026-12-17 12:50 · Commit: c1adb21 · Account: 057917759224 · Region: ap-southeast-5

## Summary

- Must items: 12 of 12 Met · Passes: Yes
- Should items: 6 of 7 Met (T4 is done by the team at 16.15)
- Since the last review: 10 improved, 0 got worse
- Live checks for 14.30: S1, S2, S3 (mentors try the app); T4 is run by the team

I read the repository and the AWS account with read-only commands. I did not call the app or the model. The live Lambda was updated at 12:38 today and uses guardrail version 3, so the code and the account match.

## Top 5 fixes

1. **T4: Record three typical uses after the final update** (Should, effort S)
   - Problem: There is no recording yet, because the final update is not done.
   - Fix: In the 16.15-16.30 buffer, run scaffold, coach and the full Stress Test loop. Take screenshots that show the time.

2. **T3: Push the tags to GitHub** (Must is Met, effort S)
   - Problem: The 5 version tags exist only on this laptop. If it fails, the rollback point is lost.
   - Fix: Push the commits and tags (`git push --follow-tags`), so the versions are stored in two places.

3. **S2: Know the guardrail's language limit** (Must is Met, effort S)
   - Problem: Guardrail content filters are strongest in English. A request in Bahasa Melayu may reach the prompt rules instead.
   - Fix: In the demo, type the tricky requests in English. Do not promise Malay blocking on stage.

4. **O2: Keep the README picture current** (Must is Met, effort S)
   - Problem: The diagram is text. It is correct today, but any change after this must update it.
   - Fix: Check the diagram once more after the last deploy.

5. **C1: Read the budget email if one arrives** (Must is Met, effort S)
   - Problem: Alerts go to the 3 team emails. Nobody owns them yet.
   - Fix: Choose one person who checks the email during the Finale.

Also needed to pass: none.

## Safe

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| S1 | Must | Met | CloudFront link, redirect-to-https (template.yaml) | - | same |
| S2 | Must | Met | Guardrail v3 READY; prompt attack HIGH; on every call | Test tricky inputs in English | improved |
| S3 | Must | Met | `firstOverLimit()` refuses long input; empty input refused | - | improved |
| S4 | Must | Met | 0 key or secret matches in `git log -p`; `.env` ignored | - | improved |
| S5 | Should | Met | Role: no managed policies; 3 scoped inline policies | - | same |
| S6 | Should | Met | AI notice in index.html; live page checked at deploy | - | improved |
| S7 | Should | Met | No IAM users; temporary SSO role; removal date in README | - | same |

## Stable

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| T1 | Must | Met | 12 s per model, 24 s total; friendly message screenshot | - | improved |
| T2 | Must | Met | HTTP API `thinkfirst-api`, stage throttle burst 50, rate 20 | - | same |
| T3 | Must | Met | 5 Git tags; rollback steps in README | Push tags to GitHub | improved |
| T4 | Should | Unknown | Team runs it in the 16.15-16.30 buffer | Screenshots with the time | same |

## Cost-controlled

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| C1 | Must | Met | Budget USD 20, credits left out; alerts 50%, 75%, 100% forecast | - | improved |
| C2 | Must | Met | maxTokens 300 to 500 on every call (index.mjs) | - | same |
| C3 | Must | Met | No running EC2, no NAT gateway; serverless stack only | - | same |
| C4 | Should | Met | docs/model-decision.md, docs/model-comparison.md | - | same |
| C5 | Should | Met | Retention 7 days; log lines hold no student text | - | improved |

## Documented

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| O1 | Must | Met | 2 alarms (OK, actions on); 3 email subscriptions confirmed | - | improved |
| O2 | Must | Met | README: what it does, diagram, deploy and rollback | Recheck after last deploy | same |
| O3 | Should | Met | 16 small commits; prompts in one section; Kiro spec | - | improved |

## Unknown items: what to show us

- T4: three screenshots or a short recording, with the time, after the final update.

## Questions for the team

- O3: who is the real example user in the spec? The User line still has a placeholder.
- T3: may the tags be pushed to GitHub?
- T2: `lambda list-function-url-configs` was denied by the sandbox (AccessDenied). The app uses API Gateway, so this does not change T2.

## History

| Date | Commit | Must Met | Should Met |
|---|---|---|---|
| 2026-12-17 12:50 | c1adb21 | 12/12 | 6/7 |
| 2026-12-16 16:10 | b387def | 5/12 | 3/7 |
