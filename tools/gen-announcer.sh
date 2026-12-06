#!/usr/bin/env bash
# Gera as falas do locutor (Piper + ffmpeg). Não commita o binário/modelo.
# Uso: PIPER_BIN=... PIPER_MODEL=... ./tools/gen-announcer.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/assets/audio/announcer"
PIPER_BIN="${PIPER_BIN:-/tmp/piper/piper/piper}"
MODEL="${PIPER_MODEL:-/tmp/piper/voices/pt_BR-edresson-low.onnx}"
TMP=/tmp/tts-ann
mkdir -p "$OUT" "$TMP"

# chave|texto|length_scale
LINES=(
  "round_1|Round 1!|0.92"
  "round_2|Round 2!|0.92"
  "round_3|Round 3!|0.92"
  "round_final|Round final!|0.95"
  "lutem|Lutem!|0.88"
  "finalize|Finalize-o!|0.9"
  "fatalidade|Fatalidade!|0.88"
  "sentenca|Sentença de sangue!|0.95"
  "vitoria|Vitória!|0.9"
  "nocaute|Nocaute!|0.9"
  "tempo|Tempo!|0.9"
  "empate|Empate!|0.95"
  "perfeito|Perfeito!|0.88"
  "combo|Combo!|0.85"
  "vence|vence!|0.95"
  "name_varkhan|Varkhan!|0.95"
  "name_lilith|Lilith!|0.95"
  "name_kazuro|Kazuro!|0.95"
  "name_brakkor|Brakkor!|0.95"
  "name_nymera|Nymera!|0.95"
  "name_pestilus|Pestilus!|0.95"
  "name_rx99|Erre-xis noventa e nove!|1.0"
  "name_fenrakk|Fenrakk!|0.95"
  "name_azrael|Azrael!|0.95"
  "name_seraphis|Seraphis!|0.95"
  "name_dullahan|Dullahan!|0.95"
  "name_magnus|Magnus!|0.95"
)

AF="rubberband=pitch=0.74915:tempo=1,highpass=f=70,lowpass=f=4200,acompressor=threshold=-18dB:ratio=7:attack=6:release=110:makeup=8,aecho=0.8:0.72:58|120:0.28|0.16,loudnorm=I=-16:TP=-1.5:LRA=7"

for item in "${LINES[@]}"; do
  key="${item%%|*}"; rest="${item#*|}"
  text="${rest%%|*}"; len="${rest##*|}"
  raw="$TMP/${key}.wav"
  echo "synthesize $key: $text"
  printf '%s\n' "$text" | "$PIPER_BIN" --model "$MODEL" --length_scale "$len" --output_file "$raw" >/dev/null
  ffmpeg -y -i "$raw" -af "$AF" -ac 1 -ar 22050 -c:a libvorbis -q:a 3 "$OUT/${key}.ogg" </dev/null 2>"$TMP/ff-${key}.log"
  ffmpeg -y -i "$OUT/${key}.ogg" -ac 1 -ar 22050 -c:a libmp3lame -b:a 48k "$OUT/${key}.mp3" </dev/null 2>>"$TMP/ff-${key}.log"
done

# manifesto com tamanhos
{
  echo "key bytes_ogg bytes_mp3"
  for item in "${LINES[@]}"; do
    key="${item%%|*}"
    printf '%s %s %s\n' "$key" "$(wc -c < "$OUT/${key}.ogg")" "$(wc -c < "$OUT/${key}.mp3")"
  done
} | tee "$OUT/MANIFEST.txt"

echo "done -> $OUT"
