#!/usr/bin/env bash
# Run in the extracted Zot module so Go can locate the exact dependencies used.
set -euo pipefail
shopt -s nocaseglob nullglob
export LC_ALL=C
printf 'Go standard library (%s)\n\n' "$(go env GOVERSION)"
cat "$(go env GOROOT)/LICENSE"

go version -m "$1" | awk '$1 == "dep" {print $2}' |
  xargs go list -mod=readonly -m -f '{{.Path}} {{.Version}} {{.Dir}}' |
  while read -r module version dir; do
    printf '\n\n===== %s %s =====\n' "$module" "$version"
    [[ -d "$dir" ]] || { echo "Missing module directory for $module" >&2; exit 1; }
    found=false
    for file in "$dir"/{licen[cs]e,copying,copyright,notice}*; do
      [[ -f "$file" && "$file" != *.go ]] || continue
      printf '\n--- %s ---\n\n' "${file##*/}"
      cat "$file"
      found=true
    done
    $found || { echo "Missing notices for $module" >&2; exit 1; }
  done
