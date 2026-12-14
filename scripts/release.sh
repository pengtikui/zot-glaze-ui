#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export COPYFILE_DISABLE=1
export ZOT_VERSION="${ZOT_VERSION:-$(awk '/^v/{print $1; exit}' upstream.lock)}"
images=false
if [[ "${1:-}" == --images ]]; then images=true; shift; fi
pnpm test
pnpm archive
version="$(cat build/ui-version.txt)"
files=(zui.tgz)
if [[ "$#" -eq 0 ]]; then set -- amd64 arm64; fi
for arch in "$@"; do
  bash scripts/embedded.sh linux "$arch"
  file="zot-glaze-ui-v$version-zot-$ZOT_VERSION-linux-$arch.tar.gz"
  tar -C "out/linux-$arch" -czf "out/release/$file" zot config.json VERSION LICENSE NOTICE \
    THIRD-PARTY.md ZOT-LICENSE ZOT-NOTICE ZOT-THIRD-PARTY.md GO-LICENSES.txt
  files+=("$file")
  if $images; then
    tag="zot-glaze-ui:v$version-zot-$ZOT_VERSION-$arch"
    image="zot-glaze-ui-v$version-zot-$ZOT_VERSION-docker-$arch.tar.gz"
    docker buildx build --platform "linux/$arch" --build-context "bundled=out/linux-$arch" --load -t "$tag" .
    docker image save "$tag" | gzip -1 > "out/release/$image"
    files+=("$image")
  fi
done
cd out/release
if command -v sha256sum >/dev/null; then
  sha256sum "${files[@]}" > SHA256SUMS
else
  shasum -a 256 "${files[@]}" > SHA256SUMS
fi
cat SHA256SUMS
