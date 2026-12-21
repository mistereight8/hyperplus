# Hub di Hyper+ Connect — immagine minima per il DS218+ (x86_64). Nessuna dipendenza oltre la libreria standard di Go.
FROM golang:1.22-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY *.go ./
COPY cmd ./cmd
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /hubd ./cmd/hubd

FROM scratch
# Certificati delle CA: servono per raggiungere i servizi push di Apple e Google.
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=build /hubd /hubd
EXPOSE 8443
ENTRYPOINT ["/hubd"]
