# Development and releases

[User guide](../README.en.md) · [简体中文](releasing.md)

## Run the web app

Use Node.js 24 and pnpm 12.21.0. Run these commands from the project root.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm dev
```

Open [http://127.0.0.1:5180](http://127.0.0.1:5180). Start a test registry separately at `http://127.0.0.1:5000` or point the app to another port with `ZOT_DEV_TARGET=http://127.0.0.1:5050 pnpm dev`.

The development server forwards only catalog, search and registry information requests. Use the embedded build to test sign-in, delete tags or copy working pull commands.

## Build and test Zot with the UI

Run `pnpm install --frozen-lockfile` first. Install Go 1.27.5, GNU Make, Bash, curl, tar and either `sha256sum` or `shasum`. The sign-in test also needs `htpasswd`.

```sh
pnpm embed
pnpm smoke
bin="out/$(go env GOOS)-$(go env GOARCH)/zot"
pnpm smoke "$bin" --auth
pnpm smoke "$bin" --demo
```

Each test starts a temporary registry. `--auth` checks sign-in, stars and sign-out. `--demo` prints a URL and keeps the registry running until you press `Ctrl+C`. Keep the matching `build/` directory for the tests to compare against the embedded files.

`pnpm embed` targets the current machine by default. It supports macOS and Linux on amd64 and arm64. For example, `ZOT_VERSION=v2.1.23 pnpm embed linux amd64` writes `out/linux-amd64/zot`.

[upstream.lock](../upstream.lock) lists supported versions with the default first. To add a version, verify the [official release](https://github.com/project-zot/zot/releases), commit and source archive SHA-256. Test sign-in, search, pulls and deletion.

For v2.1.23 and v2.1.24, the build updates `golang.org/x/net` to v0.64.0 in a temporary directory. See [zot-deps.sum](../scripts/zot-deps.sum) for the related versions and checksums.

## Label repositories by source

Edit [ui.config.json](../ui.config.json), then rebuild and replace the executable or image. With Compose, run `docker compose up -d --build --wait` in the project directory. Set `ZOT_GLAZE_UI_IMAGE` to override the default image name `zot-glaze-ui:local`.

```json
{
  "sources": [
    { "prefix": "team", "kind": "local" },
    { "prefix": "team/cache", "kind": "cache", "label": "Cached" }
  ]
}
```

“Local” and “Cached” replace the “Tagged” and “Untagged” filters. `team/web` is local. The longer prefix puts `team/cache/web` under “Cached”. Neither rule matches `team-tools/web`. The `label` field is optional.

Rules only change the display. They have no effect on sync or access permissions. Anyone can read them in the browser, so keep credentials out.

## Package a build

| Output | Command | Location |
| --- | --- | --- |
| Web files | `pnpm build` | `build/` |
| UI archive for compiling Zot | `pnpm archive` | `out/release/zui.tgz` |
| UI archive, both Linux executables and checksums | `pnpm release` | `out/release/` |
| All of the above plus both Docker archives | `pnpm release --images` | `out/release/` |

Packaging images requires Docker and Buildx. Use `pnpm release --images arm64` for ARM64 alone. To build and check the default release, run the following commands.

```sh
pnpm release --images
(cd out/release && sha256sum -c SHA256SUMS)
pnpm smoke --docker "zot-glaze-ui:v0.1.0-zot-v2.1.24-$(go env GOARCH)"
```

If `sha256sum` is unavailable, run `shasum -a 256 -c SHA256SUMS` in `out/release/`. The last command checks only the image for the host architecture.

## Before publishing

1. Review [LICENSE](../LICENSE), [NOTICE](../NOTICE) and the packaged notices in `THIRD-PARTY.md`, `ZOT-*` and `GO-LICENSES.txt`. Remove private addresses, credentials and user data.
2. Update the version in [package.json](../package.json) and both user guides. Match the Git tag to the version, for example `v0.1.0` for `0.1.0`.
3. Build from a clean checkout. Check frontend dependencies with `pnpm audit` and both Linux executables with [govulncheck](https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck), for example `govulncheck -mode binary out/linux-arm64/zot`.
4. Follow the [user guide](../README.en.md) to test offline installation, sign-in, pushes and pulls on each architecture. Test deletion only in a temporary registry.
5. Upload `SHA256SUMS` and only the files it lists. Old files may remain in the directory. Running `pnpm archive` again replaces `zui.tgz`, so repeat packaging and verification if you do.

[GitHub Actions](../.github/workflows/build.yml) checks amd64 on pull requests. A `v*` tag or manual run builds both architectures and runs the startup tests on amd64.

## Publish on GitHub

1. Push a version tag and wait for [Check and package](https://github.com/pengtikui/zot-glaze-ui/actions/workflows/build.yml) to pass. Copy the number after `/runs/` in the run URL.
2. Create a [release draft](https://github.com/pengtikui/zot-glaze-ui/releases/new) for the same tag, add notes and save the draft.
3. Run [Attach files to a release draft](https://github.com/pengtikui/zot-glaze-ui/actions/workflows/release.yml) on `main` with that run ID. It checks the files and replaces draft assets with matching names.
4. Check that the draft has five archives and `SHA256SUMS`, then click **Publish release**.

## Publish one Docker tag for both architectures

Log in to the destination registry on the machine where you ran `pnpm release --images`. Replace `example-owner` with the lowercase user or organization name. These commands upload images.

```sh
(
  set -eu
  repo=ghcr.io/example-owner/zot-glaze-ui
  version=v0.1.0-zot-v2.1.24
  for arch in amd64 arm64
  do
    docker tag "zot-glaze-ui:$version-$arch" "$repo:$version-$arch"
    docker push "$repo:$version-$arch"
  done
  docker buildx imagetools create --tag "$repo:$version" \
    "$repo:$version-amd64" "$repo:$version-arm64"
  docker buildx imagetools inspect "$repo:$version"
)
```

For a public image, verify that a signed-out client can pull it before adding the address to both user guides.

## Build from your own Zot checkout

Run `pnpm build` in this project. In a clean Zot checkout, use the absolute path to the directory named `build` without a trailing slash. The command replaces `pkg/extensions/build`.

```sh
make binary ZUI_BUILD_PATH="/absolute/path/to/zot-glaze-ui/build"
```

Zot can also download `zui.tgz` from this project's GitHub Release. The archive contains `build/index.html`.

```sh
make binary ZUI_REPO_OWNER=pengtikui ZUI_REPO_NAME=zot-glaze-ui ZUI_VERSION=v0.1.0
```

[Zot’s Makefile](https://github.com/project-zot/zot/blob/v2.1.24/Makefile#L741-L780) skips the checksum check for this attachment. To verify it, download the file, check the SHA-256, extract it and use `ZUI_BUILD_PATH`.
