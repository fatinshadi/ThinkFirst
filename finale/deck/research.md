# How the Finale deck is designed (research notes)

## What the evidence says about slides

1. **One sentence headline per slide, backed by a picture or number ("assertion-evidence").** In a study with 110 engineering students, slides built this way gave better understanding, fewer misconceptions, lower mental load and better recall later than default bullet-list slides ([Garner and Alley, Penn State](https://www.writing.engr.psu.edu/ae_comprehension.pdf); [overview of the research](https://writing.engr.psu.edu/research.html)). It also helped the presenters understand their own content better ([IJEE study](https://www.ijee.ie/latestissues/Vol32-1A/05_ijee3175ns.pdf)).
2. **Cut everything extra (coherence) and highlight what matters (signalling).** In Mayer's multimedia learning research, removing extraneous material helped learning in 23 of 23 experiments ([Mayer and Fiorella](https://edtechuvic.ca/wp-content/uploads/sites/11/2022/09/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles.pdf)). Do not put the spoken script on the slide (redundancy).
3. **Legible, simple, obvious; lead with the three strongest facts.** Y Combinator's advice for Demo Day decks ([YC: How to design a better pitch deck](https://www.ycombinator.com/blog/how-to-design-a-better-pitch-deck); [YC: Practical design, pitching](https://www.ycombinator.com/blog/practical-design-pitching)).
4. **For hackathons, the working demo decides; structure the talk against the published criteria and freeze the build early.** ([AngelHack](https://angelhack.com/blog/5-steps-from-idea-to-hackathon-winning-app/); [JetBrains, notes from the judging table](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/)).

Content was rephrased for compliance with licensing restrictions.

## What the Finale rules require (handout, 18 Dec)

- Slides AND a live demo, 6:00 hard stop, no questions. What is not shown is not scored.
- Suggested split: problem 0:00-0:45 · Before 0:45-1:30 (cut at 45 s) · live demo 1:30-4:00 · AWS and safety 4:00-5:00 · impact and growth 5:00-6:00.
- One Before and After slide: three lines (what we learned in Round 1 and why this improvement, what we fixed, one measure), with the Round 1 image unchanged.
- B4 needs one safe behaviour shown live, why we chose these AWS services, and one more way users are protected.
- C1 Level 4 needs a number or user story and one sentence judges can repeat. C2 Level 4 needs two or more growth plans with numbers.

## Rules this deck follows

- 9 slides, about 40 seconds each outside the demo. Every headline is a full sentence that states the point.
- One piece of evidence per slide: a number, a screenshot or a diagram. Body text is short; the speaker says the rest.
- Every number has a source in the speaker notes. Estimates are labelled as estimates.
- The demo slide only tells judges what to watch for; the app itself is the evidence.
- Each slide is tagged with the criteria it serves, in the speaker notes (not on the slide).

## Numbers used

| Number | Source |
|---|---|
| 17% lower grades once unrestricted GPT-4 was taken away; a tutor with safeguards largely avoided this | [Bastani et al., PNAS 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/) |
| AI-assisted essay writers showed the weakest brain connectivity of three groups (preprint) | [Kosmyna et al., MIT Media Lab 2025](https://www.media.mit.edu/publications/your-brain-on-chatgpt/) |
| 97% of Malaysian STEM students have used AI for study (global 88%); 33% are very or extremely confident they are learning while using AI, lowest of 9 countries (global 45%); 51% would use AI to write their papers if there were no rules (global 37%). n = 210 | [Studiosity Global Student Wellbeing Survey 2026, conducted with YouGov, Malaysia and Singapore STEM excerpt](https://www.studiosity.com/blog/stem-students-in-malaysia-and-singapore-ai/) |
| MOHE: AI use that replaces students' thinking may be academic misconduct; universities urged to assess whether students can explain and defend their own work | Written parliamentary replies dated 3 Dec 2026, reported 4 Dec 2026: [Can students defend their own work?](https://malaysia.news.yahoo.com/students-defend-own-higher-education-014500364.html) |
| About 1.2 million students in Malaysian higher education (Plan 2 on slide 8) | Ministry of Higher Education, minister's speech 2022 |
| Not used: single-university studies (the team asked not to name universities); HEPI 88% and Gerlich r = -0.68 are non-Malaysian; Bastani 17% (PNAS 2025) moved to speaker notes as backup | Team decision, 17 Dec |
| Claude Haiku 4.5: USD 1 per million input tokens, USD 5 per million output tokens | [Claude model overview](https://platform.claude.com/docs/en/models/haiku-4-5/overview); same list price on Bedrock |
| About 4,600 input and 900 output tokens for one full loop (estimate) | Measured per-call averages in `docs/model-comparison.md`, plus about 250 tokens per call for the Day 2 prompt rules |
| 3/10 → 6/10 after one revision; 0 of 3 → 3 of 3 loop steps | `docs/improvement-measure.md` |
