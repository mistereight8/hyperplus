#!/bin/bash
# ./rifai-presa.sh /cartella/del/gioco  : rigira solo la ripresa 5 (8,61-9,98 s) col gioco indicato e rimonta Sile-nuovo.mp4
set -e; cd /home/claude/intro
python3 prepara-gioco.py "${1:-/tmp/pg}" gioco-presa
GIOCO=gioco-presa node gira-sigla.mjs 5
./monta-sigla.sh
