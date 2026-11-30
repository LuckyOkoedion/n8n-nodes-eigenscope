# n8n-nodes-eigenscope (`0.2.19`)

Verified Community Node for **n8n** providing Two-Axis RAG Defense (`/v1/rag/ingest`, `/v1/rag/retrieve`), 4-Channel Prompt Separation & Restoration (`/v1/decompose`, `/v1/rehydrate`), and Vault Ticket Scrubbing (`/v1/vault/scrub`).

## Operations

- **RAG Defense Gate (`rag`)**
  - `ragIngest` (`POST /v1/rag/ingest`): Stage candidate chunks into the volatile 300s enclave index and inspect `sir_score`, `z_task_sufficient`, `z_spurious_anchor`, and `z_noise`.
  - `ragRetrieve` (`POST /v1/rag/retrieve`): Retrieve admitted chunks (`admitted_context`) and isolate poisoned passages (`quarantined_candidates`) under configurable `sirThreshold` `[0.15, 0.65]` and `intentThreshold` `[0.05, 0.95]`.
- **Prompt Separation & Restoration (`separation`)**
  - `decompose` (`POST /v1/decompose`): Separate private identifiers and untrusted instructions before your own n8n LLM node runs.
  - `rehydrate` (`POST /v1/rehydrate`): Restore exact vaulted values locally after your LLM call completes.
- **Vault Custody (`vault`)**
  - `vaultScrub` (`POST /v1/vault/scrub`): Explicitly zeroize an ephemeral `vlt_*` vault ticket.

## Credentials (`EigenScope OrthoCore API`)

- **Endpoint URL:** Default `https://eigenscope.guardianai.network` (allows only `https://` or loopback `http://` origins).
- **Bearer Token:** Your tenant `ORTHOCORE_API_KEY`.

## Security & Product Boundary

- **Customer-Owned AI Calls:** `n8n-nodes-eigenscope` never embeds or executes LLM provider calls. Connect any n8n HTTP Request or AI node of your choice between `Decompose` / `RAG Retrieve` and `Rehydrate`.
- **Contract Headers:** Every request enforces `X-OrthoCore-Contract-Version: 2026-10-18.v1`, lowercase UUIDv7 `X-OrthoCore-Request-Id`, and unique `X-OrthoCore-Idempotency-Key`.

## License

[Apache-2.0](LICENSE) — Guardian AI Inc. ([https://eigenscope.guardianai.network](https://eigenscope.guardianai.network))
