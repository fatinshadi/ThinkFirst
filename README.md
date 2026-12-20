# ThinkFirst

**The AI writing coach that won't write your essay. It makes you think first.**

Built with Amazon Bedrock by Team She++ (first-year, first-semester students at Universiti Malaysia Sarawak, UNIMAS) for AWS CendekiAwan 2026, Smart Education category. Top 10 finalist.

![All main screens of ThinkFirst](docs/screenshots/overview.png)

## Why

Students now use AI for study almost everywhere, but many are not sure they are still learning. In a 2026 YouGov survey of Malaysian STEM students ([Studiosity](https://www.studiosity.com/blog/stem-students-in-malaysia-and-singapore-ai/), n = 210), 97% had used AI for study and only 33% were confident they were learning while doing so. A randomised study found students who used GPT-4 without guardrails scored 17% lower once it was taken away, while a tutor-style version with safeguards largely avoided the drop ([Bastani et al., PNAS 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/)).

ThinkFirst is the safeguard: it asks questions, scores the student's thinking and never writes for them.

## What it does

1. **Thinking questions.** Enter a topic, audience and rough stance. ThinkFirst returns three questions: core claim, counterargument, evidence.
2. **Draft.** The student writes in their own words.
3. **Thinking coach.** One strength, one gap and one guiding question per reply. Asked to write the essay, it refuses.
4. **Stress Test.** Scores the originality of the student's thinking out of 10, shows the strongest objection and asks one defense question.
5. **Defend and Improve** (added after Round 1). The score starts a loop:
   - **Defend** your answer to the defense question and get feedback.
   - **Find weak spots**: unsupported sentences are highlighted, each with a question. The app never rewrites them.
   - **Revise** with a fix list, in your own words.
   - **Re-test** and see **Before and After** on screen, plus a downloadable thinking record.

## Screenshots

| | |
|---|---|
| **Start screen (phone)** ![Start screen on a phone](docs/screenshots/home-phone.png) | **Thinking questions** ![Thinking questions](docs/screenshots/1-scaffold.png) |
| **The coach refuses to write the essay** ![Thinking coach refusing](docs/screenshots/2-coach-blocked.png) | **Stress Test score** ![Stress Test](docs/screenshots/3-score-first.png) |
| **Defend your answer** ![Defend your answer](docs/screenshots/4-defend.png) | **Find weak spots** ![Weak spots](docs/screenshots/5-weak-spots.png) |
| **Fix list** ![Fix list](docs/screenshots/7-fix-list.png) | **Before and After** ![Before and After](docs/screenshots/8-before-after.png) |

## Results

- Same four-sentence draft: **3/10 before, 6/10 after one revision** (`docs/improvement-measure.md`).
- A small user test with 5 students on the live app: 4 revised and re-tested, **3 raised their score** (average 4.0 to 4.8 out of 10). The fourth found a real bug (the coach said "your draft didn't change" after a revision); it was fixed the same evening. This is a small sample, not a study.
- Scores vary between runs on the same draft, so treat any single number as an example.

## Architecture

All resources are in `ap-southeast-5` (Malaysia).

```
  Student's browser ───────────► CloudFront ──► S3 bucket (frontend/)
                                      │
                                      │ /api
                                      ▼
                           API Gateway HTTP API (throttle: burst 50, 20 requests/s)
                                      │
                                      ▼
                           Lambda thinkfirst-api (backend/index.mjs)
                           · checks input before any AI call
                           · 12 s time limit per model, friendly message on failure
                                      │
                                      ▼
                           Amazon Bedrock ── Guardrail
                           Claude Haiku 4.5, fallback Amazon Nova 2 Lite

  CloudWatch alarms ──► SNS topic ──► team emails        AWS Budget ──► team emails
```

- **Model choice:** Claude Haiku 4.5 with Amazon Nova 2 Lite as a fallback, chosen by testing both on the same drafts (`docs/model-decision.md`, `docs/model-comparison.md`).
- **Infrastructure as code:** `infra/template.yaml` (CloudFormation).
- **Prompts:** all system prompts are in the `PROMPTS START` / `PROMPTS END` section of `backend/index.mjs`.
- **Least privilege:** the Lambda role can call the two models, apply its own guardrail and write its own logs, nothing else.
- **Logs:** timing, status and error codes only, kept 7 days. Student text is never logged.
- **Cost:** about 1 US cent per full loop (estimate from measured token counts). Serverless, so nothing runs while idle.

## Keeping students safe

- **Bedrock Guardrail:** denies requests to write the student's essay (checked on student input), filters prompt attacks and harmful content, and blocks personal data such as emails, phone and card numbers.
- **False-positive handling:** a guardrail topic can also fire on a student's *argument* about AI writing tools. If only the essay topic fires and the text is not a writing request, the backend retries once with the guardrail still on (`retry: "essayTopic"` in the logs).
- **Prompt rules:** the coach never writes for the student, never invents facts, never claims to save anything and never repeats personal details.
- **Input checks:** empty and over-long input is refused before it reaches the model.
- **AI notice** on every page: "ThinkFirst uses AI. Answers may be wrong, so check important points yourself."
- **No accounts, no stored student text.**

## Run it yourself

You need your own AWS account with Amazon Bedrock model access for Claude Haiku 4.5 and Amazon Nova 2 Lite in your Region. **Bedrock bills per use: set an AWS Budget first** (`scripts/create-budget.ps1`).

```powershell
aws sso login --profile <your-profile> --use-device-code --no-browser
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-full.ps1 -AlertEmail <your-email>
```

- The scripts use an AWS CLI profile name; edit it in `scripts/` if yours is different.
- No access keys are stored anywhere. Use SSO or your own credentials.
- The deploy writes its log to `.deploy-full.txt` and should end with `DONE OK`.
- Each alert email address must confirm the SNS subscription, or no alarm emails arrive.

## Tests (no AWS calls)

```powershell
node scripts/test-filler.mjs                 # blocks drafts that repeat the same words
node scripts/test-essay-retry.mjs            # which texts count as writing requests
node scripts/test-essay-retry-handler.mjs    # the real handler against a fake Bedrock
```

## Known limitations

- Step 4 is long and busy, with many buttons.
- The accessibility switches look like plain text.
- Stress Test scores vary between runs.
- English works best; Bahasa Melayu is an idea for later.

## Repository layout

| Folder | Contents |
|---|---|
| `frontend/` | Static site (HTML, CSS, JS) |
| `backend/` | Lambda handler |
| `infra/` | CloudFormation template |
| `scripts/` | Deploy, budget and IAM check scripts, plus tests |
| `docs/` | Model decision, improvement measure and screenshots |

## Team

Nur Fatin binti Shadi (lead), Cyristal Lissa anak Riky Jackson, Amanda Ravenski Embun anak Francis. Universiti Malaysia Sarawak (UNIMAS).

## License

No license file yet. Add one (for example MIT) if you want others to reuse the code.
