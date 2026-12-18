#!/usr/bin/env bash
# Build all scouting data from a local clone of the GRID starter repo.
set -euo pipefail
cd "$(dirname "$0")"
python3 extract.py
python3 geometry.py
python3 aggregate.py
