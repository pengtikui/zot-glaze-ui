# 开发与发布

[使用说明](../README.md) · [English](releasing.en.md)

## 在本机运行

安装 Node.js 24 和 pnpm 12.21.0 后，在项目根目录启动开发服务器。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm dev
```

打开 [http://127.0.0.1:5180](http://127.0.0.1:5180)。`pnpm dev` 不会启动仓库，默认从 `http://127.0.0.1:5000` 读取数据。可用 `ZOT_DEV_TARGET=http://127.0.0.1:5050 pnpm dev` 更换测试地址。

开发模式只转发仓库列表、搜索和服务信息。要试登录、删除标签或复制拉取命令，请用下面的完整程序。

## 构建和测试完整程序

按上文安装依赖。编译需要 Go 1.27.5、GNU Make、Bash、curl、tar 和 `sha256sum` 或 `shasum`。登录测试需要 `htpasswd`。

```sh
pnpm embed
pnpm smoke
bin="out/$(go env GOOS)-$(go env GOARCH)/zot"
pnpm smoke "$bin" --auth
pnpm smoke "$bin" --demo
```

每次测试都会新建临时仓库。`--auth` 检查登录、星标和退出。`--demo` 会打印访问地址，按 `Ctrl+C` 停止并清理数据。请保留对应的 `build/`，测试会比对网页文件。

`pnpm embed` 默认构建本机版本，支持 macOS 和 Linux 的 amd64、arm64。要指定版本和平台，可运行 `ZOT_VERSION=v2.1.23 pnpm embed linux amd64`。程序在 `out/linux-amd64/zot`。

只支持 [upstream.lock](../upstream.lock) 列出的 Zot 版本，第一条为默认值。添加版本时，核对[官方发布记录](https://github.com/project-zot/zot/releases)、提交和源码包的 SHA-256，再测试登录、搜索、拉取和删除。

构建 v2.1.23 和 v2.1.24 时，脚本会在临时目录中把 `golang.org/x/net` 更新到 v0.64.0。相关依赖的版本和校验值见 [zot-deps.sum](../scripts/zot-deps.sum)。

## 设置仓库来源

编辑 [ui.config.json](../ui.config.json)，然后重新构建并替换程序或镜像。用 Compose 时，在项目目录运行 `docker compose up -d --build --wait`。默认镜像名为 `zot-glaze-ui:local`，可用 `ZOT_GLAZE_UI_IMAGE` 修改。

```json
{
  "sources": [
    { "prefix": "team", "kind": "local" },
    { "prefix": "team/cache", "kind": "cache", "label": "上游缓存" }
  ]
}
```

这会把「有标签 / 无标签」换成「本地发布 / 上游缓存」。`team/web` 属于本地发布，`team/cache/web` 按更长的前缀归入缓存，`team-tools/web` 不匹配。`label` 可省略。

规则只改变显示，不会同步镜像或修改权限。浏览器能看到全部规则，请勿写入密码或密钥。

## 打包

| 需要什么 | 命令 | 文件位置 |
| --- | --- | --- |
| 网页文件 | `pnpm build` | `build/` |
| 供 Zot 编译使用的网页压缩包 | `pnpm archive` | `out/release/zui.tgz` |
| 网页压缩包、两种架构的 Linux 程序和校验清单 | `pnpm release` | `out/release/` |
| 再加两种架构的 Docker 离线包 | `pnpm release --images` | `out/release/` |

打包镜像需要 Docker 和 Buildx。只需要 ARM64 时，用 `pnpm release --images arm64`。

```sh
pnpm release --images
(cd out/release && sha256sum -c SHA256SUMS)
pnpm smoke --docker "zot-glaze-ui:v0.2.0-zot-v2.1.24-$(go env GOARCH)"
```

没有 `sha256sum` 时，在 `out/release/` 下运行 `shasum -a 256 -c SHA256SUMS`。最后一条命令只测试本机架构的镜像。

## 发布前检查

1. 核对 [LICENSE](../LICENSE)、[NOTICE](../NOTICE) 和发布包中的 `THIRD-PARTY.md`、`ZOT-*`、`GO-LICENSES.txt`。移除私有地址、口令和真实数据。
2. 更新 [package.json](../package.json) 和中英文示例中的版本。Git 标签要和版本对应，例如 `0.2.0` 对应 `v0.2.0`。
3. 从本次提交的源码重新打包。用 `pnpm audit` 检查前端依赖，用 [govulncheck](https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck) 检查两个 Linux 程序，例如 `govulncheck -mode binary out/linux-arm64/zot`。
4. 在两种架构上按[使用说明](../README.md)测试离线安装、登录、推送和拉取。删除测试只用临时仓库。
5. 只上传本次 `SHA256SUMS` 列出的文件和清单本身。目录里可能留有旧包。重新运行 `pnpm archive` 会覆盖 `zui.tgz`，需要重新打包并校验。

[GitHub Actions](../.github/workflows/build.yml) 在合并请求中检查 amd64。推送 `v*` 标签或手动运行会打包两种架构，启动测试只跑 amd64。

## 发布到 GitHub

1. 推送版本标签，等 [Check and package](https://github.com/pengtikui/zot-glaze-ui/actions/workflows/build.yml) 通过。复制这次构建网址中 `/runs/` 后的数字。
2. 用同一标签新建 [Release 草稿](https://github.com/pengtikui/zot-glaze-ui/releases/new)，写好说明并保存。
3. 在 `main` 上手动运行 [Attach files to a release draft](https://github.com/pengtikui/zot-glaze-ui/actions/workflows/release.yml)，填入构建编号。它会校验文件并替换草稿中的同名附件。
4. 确认草稿里有 5 个包和 `SHA256SUMS`，点「Publish release」公开发布。

## 发布 Docker 镜像（可选）

在运行过 `pnpm release --images` 的机器上登录目标仓库，把 `example-owner` 换成实际的小写用户名或组织名。以下命令会上传镜像，让两种架构共用一个标签。

```sh
(
  set -eu
  repo=ghcr.io/example-owner/zot-glaze-ui
  version=v0.2.0-zot-v2.1.24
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

公开后，用未登录的客户端验证能拉取镜像，再把实际地址写进使用说明。

## 用自己的 Zot 源码编译（可选）

先在本项目运行 `pnpm build`，再到一份干净的 Zot 源码目录中运行下面的命令。把路径换成实际绝对路径，末尾保留 `build`，不要加斜杠。编译会替换 `pkg/extensions/build`。

```sh
make binary ZUI_BUILD_PATH="/absolute/path/to/zot-glaze-ui/build"
```

也可以让 Zot 从本项目的 GitHub Release 下载 `zui.tgz`。解压后应有 `build/index.html`。

```sh
make binary ZUI_REPO_OWNER=pengtikui ZUI_REPO_NAME=zot-glaze-ui ZUI_VERSION=v0.2.0
```

[Zot 的构建脚本](https://github.com/project-zot/zot/blob/v2.1.24/Makefile#L741-L780)不会核对这个附件的 SHA-256。需要验证时，先下载、核对并解压，再用 `ZUI_BUILD_PATH` 编译。
