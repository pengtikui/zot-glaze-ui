# Zot Glaze UI

[下载最新版](https://github.com/pengtikui/zot-glaze-ui/releases/latest) · [开发与发布](docs/releasing.md) · [English](README.en.md)

Zot Glaze UI 是 [Zot 镜像仓库](https://github.com/project-zot/zot) 的中英文网页界面。你可以搜索镜像、查看标签和镜像层、复制拉取命令。网页由 Zot 直接提供，无需单独部署。

这是基于 [Glaze UI](https://github.com/pengtikui/glaze-ui) 的社区项目。默认使用 Zot v2.1.24，也能构建 v2.1.23。

![Zot Glaze UI 中文界面，展示示例仓库和标签](docs/catalog-zh.jpg)

## 用 Docker 在本机试用

**示例配置允许任何能连上仓库的人推送、拉取和删除镜像。** 仅供本机试用。已有仓库请看[替换现有界面](#替换现有界面)。

安装 Git、Docker 和 Docker Compose 后运行以下命令。首次构建需要联网。

```sh
git clone https://github.com/pengtikui/zot-glaze-ui.git
cd zot-glaze-ui
docker compose up -d --build --wait
```

打开 [http://127.0.0.1:5000](http://127.0.0.1:5000)。新仓库显示「暂无仓库」是正常的。用刚构建的镜像试一次推送。

```sh
docker tag zot-glaze-ui:local 127.0.0.1:5000/demo/zot:local
docker push 127.0.0.1:5000/demo/zot:local
```

刷新页面，搜索 `demo/zot`，点击 `local` 查看详情。按 `/` 可直接搜索仓库名、标签或摘要。

- 端口被占用时，在项目根目录的 `.env` 中设置 `ZOT_PORT=5050`，重新运行启动命令。网址和推送命令也要改用 `5050`。
- 启动失败时，用 `docker compose logs --tail 50 zot` 查看原因。
- 用 `docker compose down` 停止服务，`docker compose up -d` 再次启动。数据保存在 `registry` 卷中。**停止时加 `-v` 会删除该卷。**

## 使用离线包

从 [v0.2.0 下载页](https://github.com/pengtikui/zot-glaze-ui/releases/tag/v0.2.0) 选择 Docker 镜像或 Linux 程序，另下载 `SHA256SUMS`。示例适用于 x86-64，64 位 ARM 设备请将文件名和镜像标签中的 `amd64` 换成 `arm64`。

安装前用 `sha256sum 文件名` 或 `shasum -a 256 文件名` 核对同一版本的 `SHA256SUMS`。

启动后打开 [http://127.0.0.1:5000](http://127.0.0.1:5000)。两种方式都默认允许匿名读写。

### Docker 镜像

```sh
docker load -i zot-glaze-ui-v0.2.0-zot-v2.1.24-docker-amd64.tar.gz
docker run -d --pull=never --name zot-glaze-ui -p 127.0.0.1:5000:5000 \
  -v zot-glaze-ui-data:/var/lib/registry \
  zot-glaze-ui:v0.2.0-zot-v2.1.24-amd64
```

数据保存在 `zot-glaze-ui-data` 卷中。用 `docker stop zot-glaze-ui` 停止，`docker start zot-glaze-ui` 重新启动。

### Linux 可执行文件

解压到新目录，避免覆盖已有配置。

```sh
mkdir zot-glaze-ui-run &&
  tar -xzf zot-glaze-ui-v0.2.0-zot-v2.1.24-linux-amd64.tar.gz -C zot-glaze-ui-run &&
  cd zot-glaze-ui-run &&
  ./zot serve config.json
```

按 `Ctrl+C` 停止。数据保存在当前目录的 `data/`。下次在同一目录运行 `./zot serve config.json`。

## 替换现有界面

新界面随 Zot 一起编译。请替换可执行文件或容器镜像，直接挂载 `zui.tgz` 不会生效。**沿用现有配置，不要用示例覆盖它。**

1. 选择与现有 Zot 版本一致的包。备份配置和数据，记下原镜像和数据卷名称，保留旧程序。
2. 在原配置的 `extensions` 中启用 `search` 和 `ui`，保留其他设置。先用独立的数据副本试跑。

```json
{
  "extensions": {
    "search": { "enable": true },
    "ui": { "enable": true }
  }
}
```

3. 停止旧服务，用新程序和原配置启动。两个实例不能同时写同一目录。用 Compose 时沿用原项目名和数据卷。
4. 确认能登录、拉取镜像，并能直接打开标签详情页。需要回退时，先停止新服务，再恢复原程序、配置和访问地址。

### 部署前确认

- 容器用户（UID 和 GID 均为 `65532`）要能读取 `/etc/zot/config.json`，并读写数据目录，默认是 `/var/lib/registry`。
- 将 Zot 部署在网站根路径 `/`。使用反向代理时，把整个站点转发给 Zot，包括 `/v2/_catalog` 和搜索接口。拉取命令使用网页的域名和端口。
- 对外开放前，配置 HTTPS 和 [Zot 访问权限](https://zotregistry.dev/v2.1.24/articles/authn-authz/)，限制对容器的直接访问。密码登录要求 HTTPS，本机的 `localhost`、`127.0.0.1` 和 `[::1]` 除外。

## 使用提示

- 未登录时，星标和书签保存在当前浏览器。登录后由 Zot 保存。
- 有删除权限时，打开仓库，点击标签右侧的删除按钮，输入完整标签名确认。
- 漏洞信息需要 Zot 开启扫描。首次打开会读取所有可见仓库的标签，标签越多，等待时间越长。
- 想按「本地发布」和「上游缓存」分组，见[设置仓库来源](docs/releasing.md#设置仓库来源)。

## 许可证

Zot Glaze UI 采用 [MIT 许可证](LICENSE)。Zot 和其他依赖保留各自的许可证，见 [NOTICE](NOTICE) 和发布包中的声明。
