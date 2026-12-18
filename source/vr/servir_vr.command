#!/bin/bash
# Doble clic al Mac: serveix l'experiència per HTTPS a la xarxa local (per a les ulleres VR).
cd "$(dirname "$0")"
if python3 -c "import ssl" >/dev/null 2>&1; then
  python3 servidor_https.py 8443
elif command -v npx >/dev/null 2>&1; then
  npx vite preview --host --port 8443
else
  echo "Cal Python 3 o Node.js. Instal·la Node.js (nodejs.org) i torna-ho a provar."
fi
read -p "Prem Retorn per tancar"
