#!/bin/sh
set -eu
case "${1:-local}" in
  local) out=dist; label=LOCAL ;;
  preproduction) out=dist-preproduction; label="PRÉPRODUCTION" ;;
  production) out=dist-production; label="" ;;
  *) echo "Environnement inconnu" >&2; exit 1 ;;
esac
mkdir -p "$out"/tournoi-palets "$out"/tournoi-foot
cp index.html "$out"/
cp -R commun "$out"/
cp tournoi-palets/*.html "$out"/tournoi-palets/
cp -R tournoi-palets/src "$out"/tournoi-palets/
cp tournoi-foot/*.html "$out"/tournoi-foot/

# Le fichier club.css vient d'être recopié depuis les sources.
[ -n "$label" ] || exit 0
cat >> "$out"/commun/css/club.css <<CSS
@media screen {
  body::after {
    content: "$label · TEST";
    position: fixed; bottom: 0; right: 0; z-index: 9999;
    background: #ffce52; color: #141414; padding: 4px 10px;
    font: bold 12px Arial, sans-serif; pointer-events: none;
  }
}
CSS
