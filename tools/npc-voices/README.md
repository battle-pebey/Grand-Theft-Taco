# Passers-by

Everything people on the street say is recorded ahead of time in `models/sounds/npc/<voice>/`. After adding or changing
lines in `src/game/lives.js` (`JOBS` and `SAY`):

```
pip install kokoro-onnx numpy
# put kokoro-v1.0.onnx and voices-v1.0.bin from
# https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 in one folder
KOKORO=/that/folder python tools/npc-voices/record.py
```

It records only what is missing and deletes what is no longer used. A line without a recording is read by the computer's
own voice. `cast.json` holds the 16 voices: a mix of Kokoro voices, speed, pitch in semitones and a light accent.

Kokoro-82M is Apache-2.0 and kokoro-onnx is MIT. The voices are synthetic and imitate nobody.
