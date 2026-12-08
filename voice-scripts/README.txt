ThinkFirst demo video - voice-over scripts
==========================================

What is here
  full-script.txt   All 14 lines in order, with when each line starts in the video and how long it should last.
  lines\            One text file per line (01_c1.txt ... 14_c5.txt). Paste each one into your AI voice tool.
  make-scripts.js   Rebuilds these files from the video's timings (only needed if the video is re-recorded).

How to make the voice
  1. Use the same voice and settings for all 14 lines.
  2. Paste each file from lines\ and generate one audio clip per line.
  3. Try to keep each clip close to its target length (see full-script.txt). A little shorter is fine;
     much longer may run into the next line. If a clip is too long, speed it up slightly in the voice tool.
  4. Save each clip with the SAME name as its text file, e.g. 01_c1.mp3 (or .wav), into a new folder:
       voice-scripts\audio\

Using ElevenLabs
  - Use Text to Speech with one of ElevenLabs' own library voices. Do not clone a real person's voice
    without their permission.
  - The whole script is about 1,300 characters, so all 14 lines (plus a few retries) fit in a small monthly quota.
  - Generate one line at a time (paste each file from lines\), so every clip matches one caption.
  - Settings to start with: Stability about 50%, Similarity about 75%, Style 0, Speed 1.0.
    If a clip is longer than its target, raise Speed a little (e.g. 1.05 to 1.1) and regenerate.
  - Listen for "UNIMAS": if it spells the letters out, change the text to "Unimas" for that line only.
    Also check "Socratic", "Bedrock" and "She plus plus".
  - Download each clip as MP3 and rename it to match its text file (01_c1.mp3 ... 14_c5.mp3).
  - Check your plan's terms: some plans require crediting ElevenLabs or restrict how the audio may be used.
    If credit is needed, it can go in the video description or the last slide.

Then ask Kiro to "put the new voice into the demo video". It will place each clip at its start time over
CA26_She++_UNIMAS_Demo_captions-only.mp4 and make a new MP4 (captions stay the same).

Reminder: the voice must say the same words as the captions on screen. If you change a sentence, tell Kiro so the
caption can be updated too.
