#!/bin/sh
set -eu
mkdir -p dist/tournoi-palets dist/tournoi-foot
cp index.html dist/
cp -R commun dist/
cp tournoi-palets/*.html dist/tournoi-palets/
cp -R tournoi-palets/src dist/tournoi-palets/
cp tournoi-foot/*.html dist/tournoi-foot/
