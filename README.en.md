# Zot Glaze UI

[Latest release](https://github.com/pengtikui/zot-glaze-ui/releases/latest) · [Development and releases](docs/releasing.en.md) · [简体中文](README.md)

Browse a [Zot registry](https://github.com/project-zot/zot) in English or Simplified Chinese. Search images, inspect tags and layers, and copy pull commands. Zot serves the web interface and registry on the same port.

This community project uses [Glaze UI](https://github.com/pengtikui/glaze-ui). Builds default to Zot v2.1.24 and also support v2.1.23.

![Zot Glaze UI showing sample repositories and tags](docs/catalog-en.jpg)

## Try it locally with Docker

**Anyone who can reach the example registry can push, pull and delete images.** Use it only for local testing. For an existing registry, see [Replace the current UI](#replace-the-current-ui).

Install Git, Docker and Docker Compose. The first build needs an internet connection.

```sh
git clone https://github.com/pengtikui/zot-glaze-ui.git
cd zot-glaze-ui
docker compose up -d --build --wait
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000). A fresh registry shows “No repositories”. Try pushing the image you just built.

```sh
docker tag zot-glaze-ui:local 127.0.0.1:5000/demo/zot:local
docker push 127.0.0.1:5000/demo/zot:local
```

Refresh the page, search for `demo/zot` and select `local` to see the details. Press `/` to search by repository, tag or digest.

- If port 5000 is busy, set `ZOT_PORT=5050` in `.env` at the project root and repeat the startup command. Use `5050` in the URL and push commands too.
- Check startup errors with `docker compose logs --tail 50 zot`.
- Stop with `docker compose down` and restart with `docker compose up -d`. Data stays in the `registry` volume. **Adding `-v` to the stop command deletes that volume.**

## Install from an archive

Download a Docker image or Linux executable and `SHA256SUMS` from [v0.1.0](https://github.com/pengtikui/zot-glaze-ui/releases/tag/v0.1.0). The examples use `amd64` for x86-64. For 64-bit ARM, use `arm64` in both the filename and the image tag. Run `sha256sum FILENAME` or `shasum -a 256 FILENAME` and compare the result with the matching entry in `SHA256SUMS`.

Both examples serve [http://127.0.0.1:5000](http://127.0.0.1:5000) and allow anonymous reads and writes.

### Docker image

```sh
docker load -i zot-glaze-ui-v0.1.0-zot-v2.1.24-docker-amd64.tar.gz
docker run -d --pull=never --name zot-glaze-ui -p 127.0.0.1:5000:5000 \
  -v zot-glaze-ui-data:/var/lib/registry \
  zot-glaze-ui:v0.1.0-zot-v2.1.24-amd64
```

Data lives in the `zot-glaze-ui-data` volume. Stop with `docker stop zot-glaze-ui` and restart with `docker start zot-glaze-ui`.

### Linux executable

Extract into a new directory to protect any existing configuration.

```sh
mkdir zot-glaze-ui-run &&
  tar -xzf zot-glaze-ui-v0.1.0-zot-v2.1.24-linux-amd64.tar.gz -C zot-glaze-ui-run &&
  cd zot-glaze-ui-run &&
  ./zot serve config.json
```

Press `Ctrl+C` to stop. The example stores data in `./data/`. Run `./zot serve config.json` from the same directory to restart.

## Replace the current UI

The UI is compiled into Zot. Replace the executable or container image. Mounting `zui.tgz` on a running registry has no effect. **Keep your existing configuration when upgrading.**

1. Match your current Zot version. Back up the configuration and data. Keep the old executable or image and record the volume name.
2. Enable `search` and `ui` under `extensions` in your current configuration. Keep all other settings. Test with a separate copy of the data.

```json
{
  "extensions": {
    "search": { "enable": true },
    "ui": { "enable": true }
  }
}
```

3. Stop the old service before starting the new one with the existing configuration. Never run two writers on one data directory. With Compose, keep the same project name and volume.
4. Check sign-in, pull an image and open a tag URL directly. To roll back, stop the new service and restore the previous program, configuration and routing.

### Deployment checks

- The container runs as UID and GID `65532`. It needs to read `/etc/zot/config.json` and read and write the data directory, which defaults to `/var/lib/registry`.
- If you use a reverse proxy, forward the entire site to Zot at `/`. Allow the catalog (`/v2/_catalog`) and search API. Pull commands use the host and port in the browser.
- Before allowing remote access, set up HTTPS and [Zot authentication and access rules](https://zotregistry.dev/v2.1.24/articles/authn-authz/). Restrict direct access to the container. Password sign-in requires HTTPS, `localhost`, `127.0.0.1` or `[::1]`.

## Tips

- Stars and bookmarks are saved in the browser for anonymous visitors and in Zot for signed-in users.
- If you have permission, open a repository, click the delete button next to a tag and enter the full tag name to confirm.
- Vulnerability results require scanning in Zot. The first load reads tags from every visible repository and can take longer on large registries.
- To group repositories as “Local” and “Cached”, see [Label repositories by source](docs/releasing.en.md#label-repositories-by-source).

## License

Zot Glaze UI uses the [MIT License](LICENSE). Zot and other dependencies retain their own licenses. See [NOTICE](NOTICE) and the notices in each release.
