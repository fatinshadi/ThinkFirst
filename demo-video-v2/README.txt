ThinkFirst demo video v2 (social-friendly edit)
================================================

What it is
  The same live recording of the real app (../demo-video/out/demo.mp4) and the same
  ElevenLabs "Maya" voice clips (../voice-scripts/audio/), re-edited to be faster and easier
  to watch on a phone. The first video in ../voice-scripts/final/ is untouched.

What changed from v1
  - Opens on the problem with a big animated headline from the very first frame (no logo first).
  - Live app zoomed to 1.5x and panned per step, so the UI is readable on phones.
  - Waiting time (Bedrock calls, finished typing) is fast-forwarded 6x: no dead air.
  - Big 2-5 word captions with keywords highlighted, plus "STEP n" and "LIVE APP" tags.
  - Animated cards (word pops, architecture building up, scores counting up).
  - Progress bar along the bottom.
  - Ends on the impact number: 1/10 (weak, circular argument) -> 6/10 (reasoned draft).

Rules it follows (webinar PDF p.18, p.20, p.21)
  MP4, 1920x1080, H.264/AAC, under 5 minutes, under 200 MB, recorded from the running Bedrock app,
  clear voice AND captions, starts with the problem, shows the app end to end, ends with the impact
  number, no keys or personal data on screen. File name: CA26_She++_UNIMAS_Demo.mp4

Rebuild
  node build.js            (re-renders cards the first time, then reuses them)
  node build.js --cards    (force re-render of the animated cards after editing cards.html)

Optional background music
  Put ONE royalty-free track in a folder called music/ (e.g. from the YouTube Audio Library,
  licence "no attribution required") and rebuild. It is mixed quietly and ducks under the voice.
  Don't use commercial songs: social platforms will mute or block the video.

Output
  final/CA26_She++_UNIMAS_Demo.mp4   the video
  final/captions.srt                 caption file (upload as a caption track if the platform allows)
  final/report.json                  timings, size, and whether every voice line fits
  preview/                           still frames from each section, for a quick visual check
