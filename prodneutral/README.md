# prodneutral (Isolated Module)

A small set of **product-neutral Google Cloud Go client-library snippets** demonstrating cross-service SDK configuration patterns:

| File | Pattern |
| :--- | :--- |
| `auth.go` | Application Default Credentials (ADC) and explicit credentials file |
| `connection.go` | gRPC connection pool sizing (`option.WithGRPCConnectionPool`) |
| `hostname.go` | Overriding the default regional API endpoint (`option.WithEndpoint`) |
| `lro.go` | Starting and polling long-running operations (LROs) |
| `paging.go` | Iterating paginated list responses with `NextPageToken` |
| `protobufval.go` | Constructing dynamic `structpb.Value` payloads |
| `retries.go` | Configuring gRPC backoff and retry options |
| `timeouts.go` | Applying `context.WithTimeout` and call-level timeouts |

## Why this module is isolated

This folder keeps its own `go.mod` and `go.sum` (pinned to the original 2022 GCP SDK versions) instead of sharing the repository root `go.mod`. That keeps `go test ./...` at the root of `GoPractice` fast, offline, and free of third-party dependencies.

For the full walkthrough of these patterns, see [Lesson 11: GCP Client-Library Patterns](../lessons/11-gcp-client-patterns.md).

## Building and testing

From the repository root:

```bash
make build-prodneutral
```

The tests construct real Google Cloud clients and (for `lro`, `paging`, `retries`, and `timeouts`) hit live Google Cloud APIs. Configure Application Default Credentials before running them; `TestWithManualCredentials` also requires `GOOGLE_APPLICATION_CREDENTIALS` and skips automatically when unset:

```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
make test-prodneutral
```

If you want your editor to index both modules together, create a local (gitignored) workspace:

```bash
go work init . ./prodneutral
```
