#!/bin/bash
# MÁXIMO · abre o executor local e a página. Deixe esta janela do Terminal aberta.
cd "$(dirname "$0")"
python3 collector/rodar_local.py &
sleep 2
open index.html
wait
