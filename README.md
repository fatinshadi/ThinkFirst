# ThinkFirst

The AI writing coach that won't write your essay. Built by Team She++ (Universiti Malaysia Sarawak) for AWS CendekiAwan 2026, Smart Education category.

Students go through four steps:

1. **Think**: enter a topic, audience and rough stance. ThinkFirst returns three thinking prompts (core claim, counterargument, evidence).
2. **Draft**: the student writes in their own words.
3. **Coach**: a Socratic coach names one strength and one logical gap, then asks one guiding question. It refuses to ghostwrite.
4. **Stress Test**: scores the originality of the student's own thinking, gives the strongest counterargument and one defense question.

## Architecture

All resources are in `ap-southeast-5` (Malaysia).

```
                         HTTPS
  Student's browser ───────────────► CloudFront ──► S3 bucket (frontend/: index.html, app.js, style.css)
                                         │
                                         │ /api
                                         ▼
                              API Gateway HTTP API (throttle: burst 50, 20 requests/s)
                                         │
                                         ▼
                              Lambda thinkfirst-api (backend/index.mjs)
                              · checks input (empty / too long) before any AI call
                              · 12 s time limit per model, friendly message on failure
                                         │
                                         ▼
                              Amazon Bedrock ── Guardrail thinkfirst-guardrail
                              Claude Haiku 4.5, fallback Amazon Nova 2 Lite

  CloudWatch alarms (Lambda errors, API 5xx) ──► SNS topic thinkfirst-alerts ──► team emails
  AWS Budget thinkfirst-monthly-usd (USD 20) ──► team emails
```

- Model: Claude Haiku 4.5 (`global.anthropic.claude-haiku-4-5-20251001-v1:0`), with Amazon Nova 2 Lite as a fallback. Why: `docs/model-decision.md`
- Infrastructure as code: `infra/template.yaml` (CloudFormation), stack `thinkfirst`
- All system prompts are in one place: the `PROMPTS START` / `PROMPTS END` section of `backend/index.mjs`. The Round 1 prompts are kept in `docs/prompt-before.md`
- Lambda runs under a least-privilege IAM role: it can call the two models, apply its own guardrail and write its own logs, nothing else
- Logs record timing, status and error codes only, and are kept for 7 days. Student text is never logged

## Keeping students safe

- **Guardrail** (`thinkfirst-guardrail`): denies requests to write the student's essay, filters prompt attacks and harmful content, and blocks personal data such as emails, phone and card numbers
- **Prompt rules**: the coach never writes for the student, never invents facts, never claims to save anything and never repeats personal details
- **Input checks**: empty and over-long input is refused with a clear message before it reaches the model
- **AI notice**: every page says "ThinkFirst uses AI. Answers may be wrong, so check important points yourself."

## Deploy

Deployment uses AWS SSO, so the credentials are temporary. No access keys are stored anywhere.

```powershell
aws sso login --profile thinkfirst --use-device-code --no-browser
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-role.ps1   # first time only
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-full.ps1 -AlertEmail <email1> -AlertEmail2 <email2> -AlertEmail3 <email3>
powershell -ExecutionPolicy Bypass -File .\scripts\create-budget.ps1 -Emails <email1>,<email2>,<email3>   # first time only
```

- The deploy writes its log to `.deploy-full.txt`. It should end with `DONE OK`.
- Team emails are passed when you deploy and are never saved in this repository.
- After the first deploy, each address gets an "AWS Notification - Subscription Confirmation" email and must click **Confirm subscription**, or no alarm emails arrive.
- To turn the guardrail off without removing it, add `-GuardrailEnabled false`. Run the deploy again without it to turn it back on.

## Roll back to the last working version

Each working version has a Git tag: `v1-working` (before the Day 2 safety changes), `v2-guardrail` (Day 2, guardrail v1) and `v2.1-guardrail` (Day 2, guardrail v2, current).

```powershell
git checkout v2.1-guardrail      # or v2-guardrail, v1-working
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-full.ps1 -AlertEmail <email1> -AlertEmail2 <email2> -AlertEmail3 <email3>
git checkout main                # go back to the latest code afterwards
```

For `v1-working`, run `deploy-full.ps1` with no email options: that older script does not have them. Rolling back to `v1-working` also removes the guardrail and the alarms, because they are not in that version's template.

In one sentence: check out the last good tag and run the same deploy script, which puts that version's infrastructure, backend and frontend back.

## Credentials

- The team deploys with AWS IAM Identity Center (SSO) sessions that expire after a few hours. The account has no IAM users and no access keys.
- The sandbox account and the SSO access are provided by the organisers for AWS CendekiAwan 2026 and are to be removed after the Grand Finale on 18 Dec 2026.

## Repository layout

| Folder | Contents |
|---|---|
| `frontend/` | Static site (HTML, CSS, JS) |
| `backend/` | Lambda handler |
| `infra/` | CloudFormation template |
| `scripts/` | Deploy, budget and preflight scripts, plus `test-filler.mjs` and `model-compare.mjs` |
| `docs/` | Model decision, Lab 1 prompt tests and evidence, Well-Architected review |
| `pitch-deck/` | Pitch deck source, PDF and screenshots |
| `demo-video/`, `demo-video-v2/`, `voice-scripts/`, `social-post/` | Scripts that build the demo and LinkedIn videos (media files are not committed) |

## Team

Nur Fatin binti Shadi (Team Lead), Cyristal Lissa anak Riky Jackson, Amanda Ravenski Embun anak Francis.
