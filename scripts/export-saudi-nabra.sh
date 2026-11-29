#!/bin/bash
set -euo pipefail
OUT="$1"
SRC="$2"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
REV=ef45d882f20355767190dffb2a34393ed1df74fa
BASE="https://huggingface.co/oddadmix/Nabra-Saudi-7M/resolve/$REV"
mkdir -p "$TMP/model/kokoro_patched/kokoro"
for f in config.json arabic_g2p.py af_msa.pt nabra_saudi_7m.pth kokoro_patched/kokoro/__init__.py kokoro_patched/kokoro/custom_stft.py kokoro_patched/kokoro/istftnet.py kokoro_patched/kokoro/model.py kokoro_patched/kokoro/modules.py kokoro_patched/kokoro/pipeline.py; do
 curl -fLsS --retry 2 --max-time 120 "$BASE/$f" -o "$TMP/model/$f"
done
echo "98531f832d224bcecd89e1d582db7c22e034b706bd936e33b2f1c56a99c57a9f  $TMP/model/nabra_saudi_7m.pth" | sha256sum -c -
uv venv --python 3.12 "$TMP/venv"
uv pip install --python "$TMP/venv/bin/python" --index-url https://download.pytorch.org/whl/cpu torch==2.6.0
uv pip install --python "$TMP/venv/bin/python" "transformers==4.51.3" "onnx>=1.17,<2" "onnxruntime>=1.20,<2" numpy loguru huggingface_hub "misaki[en]" phonemizer-fork espeakng-loader
"$TMP/venv/bin/python" "$(dirname "$0")/export-saudi-nabra.py" "$TMP/model" "$OUT" "$SRC"
