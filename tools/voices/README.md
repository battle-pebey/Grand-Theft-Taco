# Character voices

Every spoken line is recorded ahead of time and stored in `assets/voices/<speaker>/`. A line without a recording is read
by the computer's own voice instead, so the game never goes silent, but it sounds much worse.

After adding or changing lines in `src/lines.js`, `src/story.js` or `src/ui/talk.js`:

```
pip install kokoro-onnx numpy
# put kokoro-v1.0.onnx and voices-v1.0.bin from
# https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 in one folder
KOKORO=/that/folder python tools/voices/record.py
```

It records only what is missing, deletes what is no longer used, and works out the mouth shapes from the sound. It needs
Node and ffmpeg (with libopus and rubberband). `cast.json` holds each character's voice: a mix of Kokoro voices, speed,
pitch in semitones and Latin accent (0 to 2).

Kokoro-82M is Apache-2.0 and kokoro-onnx is MIT. The voices are synthetic and imitate nobody.
