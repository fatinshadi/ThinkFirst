# Well-Architected review: She++, ThinkFirst

Date: 2026-12-16 16:10 · Commit: b387def (plus 8 uncommitted changes) · Account: 057917759224 · Region: ap-southeast-5

## Summary

- Must items: 5 of 12 Met · Passes: Not yet
- Should items: 3 of 7 Met
- Since the last review: first review
- Live checks for 14.30: S1, S2, S3 (mentors try the app); T4 is run by the team

I read the repository (including files not yet committed) and the AWS account. I did not call the app or the model. The live Lambda was last updated on 2026-12-08, so it is older than the local code.

## Top 5 fixes

1. **S2: Add a Bedrock guardrail** (Must, effort M)
   - Problem: No guardrail exists in the account or the code, so nothing blocks harmful or "ignore your rules" requests.
   - Fix: Create a guardrail with content and prompt-attack filters. Pass it in the model call and allow `bedrock:ApplyGuardrail` for it.

2. **C1: Create a USD 20 budget alert** (Must, effort S)
   - Problem: The account has no budget, so nobody is warned before the USD 20 runs out.
   - Fix: Make an AWS Budget of USD 20 with email alerts at 50% and 75%.

3. **S3: Refuse over-long input, do not cut it** (Must, effort S)
   - Problem: The server silently cuts long text instead of refusing it with a message.
   - Fix: Return a clear error when a field is over its limit, and show it on the page.

4. **O1: Add an error alarm with email** (Must, effort S)
   - Problem: There is no alarm and no email subscription, so nobody learns when the app breaks.
   - Fix: Alarm on Lambda errors, notify an SNS topic, and click the confirmation link in the email.

5. **T3: Name a last working version** (Must, effort S)
   - Problem: There is no Git tag, no Lambda version and no rollback steps.
   - Fix: Tag commit b387def, publish a Lambda version, and add three rollback lines to the README.

Also needed to pass: T1 (set a timeout and two attempts on the Bedrock client), S4 (add `.env` to `.gitignore`).

## Safe

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| S1 | Must | Met | template.yaml:207 redirect-to-https; distribution in stack | - | new |
| S2 | Must | Missing | No guardrail in code; `list-guardrails` returned none | Create guardrail, pass `guardrailConfig` | new |
| S3 | Must | Partial | Empty refused (index.mjs:234); long text is cut, not refused (:131) | Refuse with a message | new |
| S4 | Must | Partial | No secrets in any commit; `.env` missing from .gitignore | Add `.env*` to .gitignore | new |
| S5 | Should | Met | Role allows only InvokeModel and own logs; no wildcard actions | Add scoped ApplyGuardrail with S2 | new |
| S6 | Should | Missing | Only a privacy note (index.html:452); no AI-may-be-wrong notice | Add one visible sentence | new |
| S7 | Should | Met | No IAM users in account; deploys use temporary SSO role | Optional: note lease end in README | new |

## Stable

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| T1 | Must | Partial | Friendly messages, 20 s browser limit (app.js:231,240); no Bedrock timeout | Set client timeout, max two attempts | new |
| T2 | Must | Met | Burst 50, rate 20 (template.yaml:146-147); live stage matches | - | new |
| T3 | Must | Partial | Deployed from code; no tag, Lambda version or rollback steps | Tag, publish version, add README steps | new |
| T4 | Should | Unknown | No recording yet after the final update | Team records three uses on Day 2 | new |

## Cost-controlled

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| C1 | Must | Missing | `describe-budgets` returned no budget | Create USD 20 budget, alerts at 50% and 75% | new |
| C2 | Must | Met | maxTokens set on every call (index.mjs:148,158) | - | new |
| C3 | Must | Met | No EC2, NAT, load balancer or database; stack is serverless | - | new |
| C4 | Should | Met | docs/model-decision.md, model-comparison.md (not yet committed) | Commit the files | new |
| C5 | Should | Partial | Retention 14 days (template.yaml:79); no personal data logged | Change to 7 days, redeploy | new |

## Documented

| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| O1 | Must | Missing | No alarms and no SNS subscriptions found | Add error alarm with confirmed email | new |
| O2 | Must | Met | README.md text diagram (lines 16-18), deploy steps (25-33) | Optional: add a picture | new |
| O3 | Should | Partial | One commit; prompts in index.mjs; no .kiro/specs | Small commits; write the Day 2 spec | new |

## Unknown items: what to show us

- T4: a screenshot or recording, with the time, of three typical uses after the final update.

## Questions for the team

- Did you make a budget or an alarm somewhere else? I found none in this account.
- Will you redeploy before the 16.30 lock on Day 2? The S3 and T1 results describe the local code, not the live app.

## History

| Date | Commit | Must Met | Should Met |
|---|---|---|---|
| 2026-12-16 16:10 | b387def | 5/12 | 3/7 |
