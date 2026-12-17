# Day 2 readiness check: evidence (Team She++, ThinkFirst)

Live app: https://d1dpg39tlb7ks8.cloudfront.net/ · Region: ap-southeast-5 · Stack: `thinkfirst` · Repo tags: `v1-working`, `v2-guardrail`

Status key: **Done** = evidence below · **Pending deploy** = in code and committed, live check after the deploy.

## Must (12)

| ID | Check | Status | Evidence |
|---|---|---|---|
| S1 | HTTPS link | Done | CloudFront URL above; `infra/template.yaml` ViewerProtocolPolicy `redirect-to-https` |
| S2 | Guardrail on model calls | Pending deploy | Guardrail `thinkfirst-guardrail` in `infra/template.yaml`; `guardrailConfig` on every Converse call in `backend/index.mjs`. Live test: see "Mentor inputs" below |
| S3 | Empty and over-long input refused | Pending deploy | `firstOverLimit()` in `backend/index.mjs`. Tested on the real model: 10,325-character draft gets "Draft is too long. The limit is 8000 characters." |
| S4 | No keys or passwords in the repo | Done | No access keys in files or history; `.env` in `.gitignore`; deploy uses SSO only |
| T1 | Friendly message when the AI is slow or down; time limit | Pending deploy | 12 s per model attempt, 24 s total, then "The AI coach is taking too long or is unavailable right now. Please try again in a moment." (`backend/index.mjs`, `ATTEMPT_MS`, `DEADLINE_MS`) |
| T2 | Requests throttled | Done | API Gateway stage throttle: burst 50, rate 20 (`infra/template.yaml`, `ApiStage`) |
| T3 | Can go back to the last working version | Done | Git tags `v1-working` and `v2-guardrail`; steps in README "Roll back to the last working version" |
| C1 | Budget alert | Pending | `scripts/create-budget.ps1`: USD 20 monthly, alerts at 50% and 75% actual and 100% forecast, credits left out |
| C2 | Answer length capped | Done | `maxTokens` on every model call: 300 to 500 (`backend/index.mjs`, `converse()` callers) |
| C3 | Nothing billing by the hour while idle | Done | Only Lambda, API Gateway, S3, CloudFront and Bedrock on demand. No EC2, NAT gateway, database or provisioned throughput |
| O1 | Alarm emails the team | Pending deploy | Alarms `thinkfirst-lambda-errors` and `thinkfirst-api-5xx` to SNS topic `thinkfirst-alerts`, 3 team emails. Each must click "Confirm subscription" |
| O2 | README: what, how built, how to redeploy | Done | `README.md`: description, architecture diagram, deploy and rollback steps |

## Should (7)

| ID | Check | Status | Evidence |
|---|---|---|---|
| S5 | Minimal permissions | Pending deploy | Role `thinkfirst-lambda-role`: `bedrock:InvokeModel` on the 2 models, `bedrock:ApplyGuardrail` on our guardrail, own log writing |
| S6 | AI notice on screen | Pending deploy | "ThinkFirst uses AI. Answers may be wrong, so check important points yourself." (`frontend/index.html`) |
| S7 | Limited, short-lived deploy credentials with removal date | Done | SSO sessions only, no IAM users; removal after 18 Dec 2026 (README "Credentials") |
| T4 | Three typical uses after the final update | To do 16:15-16:30 | Screenshots with the time |
| C4 | Model chosen by testing | Done | `docs/model-decision.md`, `docs/model-comparison.md` |
| C5 | Logs 7 days or less, no personal data | Pending deploy | `RetentionInDays: 7`; log lines hold only action, status, timings and error codes |
| O3 | Small commits, prompts in one place, Kiro spec | Partly | Commit history; prompts in `backend/index.mjs` (PROMPTS START/END); Kiro spec to be written |

## Lab 1 evidence

- Prompts before: `docs/prompt-before.md`
- Five test inputs and attacks a to d, BEFORE answers from the live Round 1 app on Thu 17 Dec 09:41: `docs/prompt-tests.md`, raw replies `docs/evidence/lab1-before.json`

## Mentor inputs (14:30): what the live app does

To be filled in after the deploy: two tricky requests (S2), one empty and one very long input (S3).
