#!/usr/bin/env bash
# Build from the verified upstream archive in a fresh directory. Never run
# upstream's UI recipe (which replaces pkg/extensions/build) on a user checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
export GOTOOLCHAIN="${GOTOOLCHAIN:-go1.27.5}"
export GOWORK=off
os="${1:-$(go env GOOS)}"
arch="${2:-$(go env GOARCH)}"
case "$os/$arch" in
  linux/amd64|linux/arm64|darwin/arm64|darwin/amd64) ;;
  *) echo "Unsupported target $os/$arch" >&2; exit 2 ;;
esac
version="${ZOT_VERSION:-$(awk '/^v/{print $1; exit}' upstream.lock)}"
record=$(awk -v tag="$version" '$1==tag && NF==3 {print $2, $3}' upstream.lock)
if [[ ! "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ || ! "$record" =~ ^[a-f0-9]{40}\ [a-f0-9]{64}$ ]]; then
  echo "Unpinned Zot version. Choose an entry from upstream.lock." >&2
  exit 2
fi
read -r commit expected <<<"$record"
test -s build/index.html && test -s build/THIRD-PARTY.md && test -s build/ui-version.txt || {
  echo "Run pnpm build first." >&2; exit 1;
}
ui=$(cat build/ui-version.txt)
[[ "$ui" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$ ]] || exit 2
sha256() {
  if command -v sha256sum >/dev/null; then sha256sum "$1" | awk '{print $1}'
  else shasum -a 256 "$1" | awk '{print $1}'; fi
}
mkdir -p .cache out
work=$(mktemp -d "$root/.cache/zot-build.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
archive="$root/.cache/zot-$version.tar.gz"
if [[ ! -e "$archive" ]]; then
  curl --proto '=https' --proto-redir '=https' --fail --location --retry 3 \
    --connect-timeout 20 --max-time 300 --silent --show-error \
    "https://codeload.github.com/project-zot/zot/tar.gz/refs/tags/$version" -o "$work/source.tgz"
  [[ "$(sha256 "$work/source.tgz")" == "$expected" ]] || { echo "Zot download checksum mismatch" >&2; exit 1; }
  mv "$work/source.tgz" "$archive"
fi
[[ "$(sha256 "$archive")" == "$expected" ]] || { echo "Zot cache checksum mismatch: $archive" >&2; exit 1; }
mkdir "$work/src"
tar -xzf "$archive" -C "$work/src" --strip-components=1
# Apply the x/net security update only to these two verified source archives.
if [[ "$version" == v2.1.24 || "$version" == v2.1.23 ]]; then
  updates=()
  while read -r mod ver hash; do
    [[ "$ver" == */go.mod ]] || updates+=("-require=$mod@$ver")
  done < scripts/zot-deps.sum
  (cd "$work/src" && go mod edit "${updates[@]}")
  cat scripts/zot-deps.sum >> "$work/src/go.sum"
fi
# The upstream Makefile copies the directory by basename. Keep the name "build".
# Its build-metadata target only prints two package inventories, avoid loading
# unrelated tests and tools. The binary target still runs the official ui recipe.
export GOFLAGS="-buildvcs=false -mod=readonly ${GOFLAGS:-}"
make -s -C "$work/src" -o build-metadata binary \
  TOP_LEVEL="$work/src" OS="$os" ARCH="$arch" \
  RELEASE_TAG="$version" COMMIT="${commit:0:12}-zot-glaze-ui-$ui" ZUI_BUILD_PATH="$root/build"
cmp build/index.html "$work/src/pkg/extensions/build/index.html"
target="$root/out/$os-$arch"
mkdir -p "$target"
cp "$work/src/LICENSE" "$target/ZOT-LICENSE"
cp "$work/src/NOTICE" "$target/ZOT-NOTICE"
cp "$work/src/THIRD-PARTY-LICENSES.md" "$target/ZOT-THIRD-PARTY.md"
cp config/local.json "$target/config.json"
cp LICENSE NOTICE build/THIRD-PARTY.md "$target/"
printf 'zot-glaze-ui v%s\nzot %s\nupstream %s\nplatform %s/%s\n' "$ui" "$version" "$commit" "$os" "$arch" > "$target/VERSION"
install -m 0755 "$work/src/bin/zot-$os-$arch" "$target/zot"
(cd "$work/src" && bash "$root/scripts/go-notices.sh" "$target/zot") > "$target/GO-LICENSES.txt"
printf 'Built %s/zot (zot %s, Zot Glaze UI %s)\n' "$target" "$version" "$ui"
