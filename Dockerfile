FROM --platform=$BUILDPLATFORM node:24-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8 AS frontend
WORKDIR /ui
COPY package.json pnpm-lock.yaml ./
RUN npm install --global pnpm@12.21.0 && pnpm install --frozen-lockfile
COPY src/ src/
COPY public/ public/
COPY scripts/notices.mjs scripts/
COPY index.html tsconfig.json vite.config.ts ui.config.json LICENSE NOTICE ./
RUN pnpm build

FROM --platform=$BUILDPLATFORM golang:1.27.5-bookworm@sha256:d4287285014a0f2664e06158c254c19ac707abbdc2120e66cf6a5b6b6d29ed8f AS builder
WORKDIR /app
COPY scripts/embedded.sh scripts/go-notices.sh scripts/zot-deps.sum scripts/
COPY config/local.json config/
COPY upstream.lock LICENSE NOTICE ./
COPY --from=frontend /ui/build/ build/
ARG TARGETOS
ARG TARGETARCH
ARG ZOT_VERSION
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    bash scripts/embedded.sh "$TARGETOS" "$TARGETARCH" && mv "out/$TARGETOS-$TARGETARCH" /dist

# Release jobs may supply this stage via --build-context bundled=out/linux-<arch>.
FROM scratch AS bundled
COPY --from=builder /dist/ /

FROM gcr.io/distroless/base-debian13:nonroot@sha256:90ec1ffea069bc956aefca8e868eaf22db7126950e25fc63913c07a5c518ec75
LABEL org.opencontainers.image.title="Zot Glaze UI" \
      org.opencontainers.image.source="https://github.com/pengtikui/zot-glaze-ui" \
      org.opencontainers.image.description="An independent zot build with a compact bilingual web interface"
COPY --from=bundled /zot /usr/bin/zot
COPY --from=bundled /VERSION /LICENSE /NOTICE /ZOT-LICENSE /ZOT-NOTICE /ZOT-THIRD-PARTY.md /GO-LICENSES.txt /THIRD-PARTY.md /usr/share/doc/zot-glaze-ui/
COPY config/container.json /etc/zot/config.json
USER 65532:65532
WORKDIR /var/lib/registry
EXPOSE 5000
ENTRYPOINT ["/usr/bin/zot"]
CMD ["serve", "/etc/zot/config.json"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["/usr/bin/zot", "healthcheck", "/etc/zot/config.json"]
