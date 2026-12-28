#!/bin/bash
# Publishes the branch north as the test version at /next/. Commit first. Does not change the normal game.
set -e
cd "$(dirname "$0")/.."; [ "$(git branch --show-current)" = north ] && [ -z "$(git status --porcelain)" ] || { echo "Be on north with everything committed"; exit 1; }
git push -q origin north; git checkout -q main; trap 'git checkout -q north' EXIT; git pull -q --ff-only origin main
git commit -q --allow-empty -m "Publish the test version: ${1:?say in a few words what is new}"; git push -q origin main; sleep 6; gh run list -L 1
echo "About 10 minutes. Then check the log for 'passed' and 'Reported success!'."
