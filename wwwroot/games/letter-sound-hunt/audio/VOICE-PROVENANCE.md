# Offline whole-word recordings

These packaged object names and coaching clips were generated locally with Kokoro-82M v1.0, stock American English `af_heart`, at speed 0.88. No custom speaker imitation, runtime model, external speech service, or browser voice fallback is used. Playback follows an intentional picture tap, scene change or Listen; Sound off and exit cancel the complete sequence. The stock voice is an adult voice; these are generated recordings, not a named human narrator.

Sources and licensing:
- Upstream model: https://huggingface.co/hexgrad/Kokoro-82M (model card declares Apache-2.0 licensed weights and describes permissive training data).
- Stock voice documentation: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md (`af_heart`).
- ONNX conversion/model and voice: https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (Apache-2.0 model card).
- Renderer: kokoro-onnx 0.4.9, https://github.com/thewh1teagle/kokoro-onnx (MIT); CPU ONNX Runtime. Renderer/model not shipped with the app.
- Apache-2.0 terms: https://www.apache.org/licenses/LICENSE-2.0

Downloaded source SHA-256 values matched the hosting repository's LFS metadata:
- `onnx/model.onnx`: `8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb`
- `voices/af_heart.bin`: `d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b`

Encoding: mono 24 kHz MP3, 48 kbps; 100ms leading and 150ms trailing silence. Inputs are the public object names and letter-name instructions. The prompt uses a familiar whole-word example. No isolated stop-consonant recording is included: an added vowel would misteach the sound. A highlighted visual mouth-action cue supports the spoken example. Checked mono 24 kHz encoding and durations; browser playback is exercised by acceptance tests. These checks do not certify pronunciation. Subjective warmth/pronunciation should be auditioned on the target device; automated checks do not certify voice realism.
