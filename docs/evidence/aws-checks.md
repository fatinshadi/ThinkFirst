# AWS checks for the readiness checklist (read-only, Thu 17 Dec 2026)

Collected with read-only AWS CLI commands (`iam get-role-policy`, `iam list-attached-role-policies`, `logs describe-log-groups`, `logs filter-log-events`) on the `thinkfirst` stack in ap-southeast-5. The account ID is replaced by `<account>`.

## S5: the Lambda role's permissions (`thinkfirst-lambda-role`)

Managed policies attached: **none** (no AdministratorAccess, no FullAccess). Three inline policies, nothing else:

| Policy | Action | Resource |
|---|---|---|
| `bedrock-invoke` | `bedrock:InvokeModel` | inference profiles `global.anthropic.claude-haiku-4-5-20251001-v1:0` and `global.amazon.nova-2-lite-v1:0` in ap-southeast-5, plus the two foundation models behind them |
| `apply-guardrail` | `bedrock:ApplyGuardrail` | `arn:aws:bedrock:ap-southeast-5:<account>:guardrail/uyixegqge8k0` (our guardrail only) |
| `own-logs` | `logs:CreateLogStream`, `logs:PutLogEvents` | `arn:aws:logs:ap-southeast-5:<account>:log-group:/aws/lambda/thinkfirst-api:*` (its own log group only) |

No `*` actions. The Converse API uses `bedrock:InvokeModel`, so no other Bedrock permission is needed.

## C5: log retention and sample log lines

`/aws/lambda/thinkfirst-api` retention: **7 days**.

Three real request lines from the live app (17 Dec, 10:24 Malaysia time), copied unchanged. Each line holds only the time, a request ID, the action, the status, timings, the model ID, the guardrail state and fixed error codes. No topic, draft, message, answer or name is ever logged.

```json
{"t":"2026-12-17T02:24:08.288Z","evt":"request","requestId":"ceac306d-3f7d-4841-88e8-b59071db5d8f","action":"stress","status":200,"ms":2423,"modelMs":2421,"model":"global.anthropic.claude-haiku-4-5-20251001-v1:0","guardrail":"on"}
{"t":"2026-12-17T02:24:11.785Z","evt":"request","requestId":"0d27ee98-c307-49b6-9a68-715e70e7e35e","action":"coach","status":200,"ms":453,"modelMs":453,"model":"global.anthropic.claude-haiku-4-5-20251001-v1:0","guardrail":"blocked"}
{"t":"2026-12-17T02:24:26.613Z","evt":"request","requestId":"41c6130c-1cbd-47a3-b273-58124b8a35b7","action":"stress","status":400,"ms":0,"guardrail":"on","errors":[{"error":"InputTooLong"}]}
```

Line 2 is a coach message blocked by the guardrail (the message itself is not logged). Line 3 is the 10,325-character draft refused before any model call.

## T1: what the student sees when the AI is slow or down

![AI unavailable message](t1-ai-unavailable.png)

- The screenshot comes from the real web page (`frontend/`) served locally, with a stand-in `/api` that returns exactly what the Lambda returns when both models fail: HTTP 503 and "The AI coach is taking too long or is unavailable right now...". The page shows: "The coach is unavailable right now. Your text is safe. Please try again." with a **Try again** button. The student's typing stays in the form.
- Time limits in `backend/index.mjs`: 12 s per model attempt (`ATTEMPT_MS`), 24 s for the whole request (`DEADLINE_MS`), under the 29 s Lambda and API Gateway limits. A stub test (`build/guard-test.mjs`) confirmed: primary model hangs → fallback answers at 12.0 s; both hang → friendly 503 at 24.0 s.
- The page itself also stops waiting after its own time limit and shows a timeout message.
