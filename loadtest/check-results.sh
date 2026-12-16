#!/usr/bin/env sh
# Fails the CI step if k6 did not produce a readable summary for a mode,
# so a run can never "pass" without results.
MODE="$1"
ok=0
for f in loadtest/results/"$MODE"-*.txt; do
  [ -e "$f" ] || continue
  ok=1
done
if [ "$ok" -ne 1 ]; then
  echo "::error::No k6 summary for '$MODE' in loadtest/results/"
  ls -la loadtest/results/ || true
  for j in loadtest/results/"$MODE"-*.json; do
    [ -e "$j" ] && echo "Metric keys in $j:" && jq -c '.metrics | keys' "$j"
  done
  exit 1
fi
cat loadtest/results/"$MODE"-*.txt
