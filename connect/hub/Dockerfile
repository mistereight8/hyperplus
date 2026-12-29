# Hub di Hyper+ Connect — immagine minima per il DS218+ (x86_64). Nessuna dipendenza oltre la libreria standard di Go.
FROM golang:1.22-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY *.go ./
COPY cmd ./cmd
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /hubd ./cmd/hubd
# Cartelle per i volumi: un volume Docker nuovo eredita proprietario e permessi da qui.
RUN mkdir -p /out/data /out/secrets /out/app && chmod 700 /out/data /out/secrets

FROM scratch
# Certificati delle CA: servono per raggiungere i servizi push di Apple e Google.
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=build /hubd /hubd
COPY --from=build --chown=65532:65532 /out/ /
# Nutria Fight Club per il telefono, servito su "/nfc/" (cartella scritta da tools/nfc/telefono/prepara.py; può essere vuota).
# Sta prima dell'app: se cambia solo l'app questo strato non si rifà.
COPY nfc/ /nfc/
# App per il telefono (PWA), servita dal Hub su "/".
COPY app/ /app/
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/hubd"]
