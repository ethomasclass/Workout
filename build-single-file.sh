#!/usr/bin/env bash
# Bundle the app into one self-contained HTML file (dist/beast30.html).
# Handy for AirDropping to a phone, emailing to yourself, or publishing
# somewhere that only takes a single file.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
python3 build-single-file.py
echo "built dist/beast30.html"
