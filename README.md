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
Browser -> CloudFront + S3 (frontend/) -> API Gateway (throttled) -> Lambda (backend/index.mjs) -> Amazon Bedrock
```

- Model: Claude Haiku 4.5 (`global.anthropic.claude-haiku-4-5-20251001-v1:0`), with Amazon Nova 2 Lite as a fallback
- Infrastructure as code: `infra/template.yaml` (CloudFormation)
- Lambda runs under a least-privilege IAM role
- Logs record timing, status and error codes only. Student text is never logged

## Deploy

Deployment uses AWS SSO. No access keys are stored anywhere.

```powershell
aws sso login --profile thinkfirst
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-role.ps1   # first time only
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-full.ps1
```

## Repository layout

| Folder | Contents |
|---|---|
| `frontend/` | Static site (HTML, CSS, JS) |
| `backend/` | Lambda handler |
| `infra/` | CloudFormation template |
| `scripts/` | Deploy and preflight scripts |
| `pitch-deck/` | Pitch deck source, PDF and screenshots |
| `demo-video/`, `demo-video-v2/`, `voice-scripts/`, `social-post/` | Scripts that build the demo and LinkedIn videos (media files are not committed) |

## Team

Nur Fatin binti Shadi (Team Lead), Cyristal Lissa anak Riky Jackson, Amanda Ravenski Embun anak Francis.
