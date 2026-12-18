---
id: 11-gcp-client-patterns
number: 11
title: GCP Client-Library Patterns (Optional)
subtitle: Isolated prodneutral module covering ADC, connection pools, endpoints, LROs, paging, retries, and timeouts
group: Isolated Module
exercise: prodneutral
run: make build-prodneutral
test: make test-prodneutral
estimated_minutes: 15
tags: [gcp, grpc, protobuf, client-options, optional]
optional: true
---

## Goal

Review eight **product-neutral** Google Cloud Go client-library patterns stored inside the isolated `prodneutral/` module. These snippets were written for cross-service SDK documentation (and later kept out of the root `go.mod` so `GoPractice` stays fast, offline, and dependency-free).

> **Note:** `prodneutral/` keeps its own `go.mod` and `go.sum` pinned to the original 2022 Google Cloud SDK versions. Running `go test ./...` at the repository root intentionally skips it.

## Pattern map

| File | Key API / Option | What it demonstrates |
| :--- | :--- | :--- |
| `auth.go` | `option.WithCredentialsFile` | Defaulting to Application Default Credentials (ADC) versus passing an explicit JSON key path |
| `connection.go` | `option.WithGRPCConnectionPool` | Opening a pool of gRPC channels instead of sharing one TCP connection under heavy load |
| `hostname.go` | `option.WithEndpoint` | Routing calls to a regional endpoint such as `eu-vision.googleapis.com:443` |
| `lro.go` | `longrunning` + `op.Name()` | Starting a long-running operation, recording its operation name, and polling/resuming it later |
| `paging.go` | `NextPageToken` loop | Stepping through paginated IAM list results until `resp.NextPageToken == ""` |
| `protobufval.go` | `structpb.NewValue` | Building dynamic, schema-less `google.protobuf.Value` messages from Go maps |
| `retries.go` | `grpc.WithConnectParams` / `backoff` | Customizing client retry and backoff behavior |
| `timeouts.go` | `context.WithTimeout` + `gax.CallOption` | Bounding an entire request with a context deadline or tuning per-call gRPC keepalive/options |

## Core concepts

- **Why keep an isolated `go.mod`?** Go treats any subdirectory containing its own `go.mod` as a separate module. Keeping `prodneutral/go.mod` separate means learners cloning `GoPractice` never wait to download dozens of transitive gRPC/protobuf modules just to run `kata1`–`kata5`.
- **Prefer ADC over key files:** In production (Cloud Run, GKE, Compute Engine) and local dev (`gcloud auth application-default login`), `storage.NewClient(ctx)` with no credential option automatically picks up the active identity. Avoid hardcoding service-account JSON paths inside source files or tests.
- **Reuse clients, close them on shutdown:** Google Cloud Go clients are safe for concurrent use and manage connection pools internally. Create one client per process or long-lived worker, and call `defer client.Close()` when tearing down (as shown in `auth.go` and `paging.go`).
- **Always bound network calls with a `context`:** `context.WithTimeout` lets cancellation propagate cleanly across RPC boundaries so a stalled backend cannot hang your goroutine forever.

## What was cleaned up during isolation

- **Moved `go.mod` and `go.sum` from the repo root into `prodneutral/`:** Previously the root module itself was named `module prodneutral`, pulling GCP SDK dependencies into the top-level repo.
- **Removed a hardcoded local path in `auth_test.go`:** `TestWithManualCredentials` previously pointed to a local file on one machine; it now reads `GOOGLE_APPLICATION_CREDENTIALS` and calls `t.Skip(...)` when unset.

## Run and test

```bash
# Compile the isolated module without hitting live APIs:
make build-prodneutral

# Run live integration tests (requires ADC; set env var for manual-credentials test):
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
make test-prodneutral
```

If you want your editor to index both the root module and `prodneutral/` together, create a local (gitignored) workspace:

```bash
go work init . ./prodneutral
```
