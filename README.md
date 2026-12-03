# n8n-nodes-eigenscope (`0.2.23`)

Verified Community Node for **n8n** providing Two-Axis RAG Defense (`/v1/rag/ingest`, `/v1/rag/retrieve`), 4-Channel Prompt Separation & Restoration (`/v1/decompose`, `/v1/rehydrate`), and Vault Ticket Scrubbing (`/v1/vault/scrub`).

## Installation

### In n8n (Recommended)
1. Open **Settings → Community Nodes** in your n8n instance and click **Install**.
2. Enter `n8n-nodes-eigenscope` and confirm installation.

### Self-Hosted / npm CLI
```bash
npm install n8n-nodes-eigenscope
```

## Setup & Credentials (`EigenScope OrthoCore API`)

1. Sign in to the EigenScope Portal at [https://eigenscope.guardianai.network](https://eigenscope.guardianai.network) (or use your self-hosted EigenScope gateway URL) and generate a tenant API key (`ORTHOCORE_API_KEY`).
2. In n8n, go to **Credentials → Add Credential → EigenScope OrthoCore API**:
   - **Endpoint URL:** `https://eigenscope.guardianai.network` (or your attested HTTPS / loopback `http://127.0.0.1` endpoint).
   - **Bearer Token (`ORTHOCORE_API_KEY`):** Paste your tenant API key.

## Operations

- **RAG Defense Gate (`rag`)**
  - `ragIngest`: Stage candidate chunks into the volatile 300s enclave index (`docId`, `title`, `text`, optional `sirThreshold` / `intentThreshold`).
  - `ragRetrieve`: Retrieve screened passages (`admitted_context`) and isolate injected passages (`quarantined_candidates`). Honors user-configured `topK` (`1–100`), `candidatePoolN` (`1–512`), `sirThreshold` (`0.15–0.65`), and `intentThreshold` (`0.05–0.95`).
- **Prompt Separation & Restoration (`separation`)**
  - `decompose`: Separate sensitive entities, credentials, and untrusted instructions before your own n8n AI/LLM node runs, returning `task_core` and a single-use `vault_ticket`.
  - `rehydrate`: Deterministically restore exact original values into your LLM response using `vault_ticket` and scrub ephemeral session state.
- **Vault Custody (`vault`)**
  - `vaultScrub`: Explicitly zeroize an ephemeral `vlt_*` vault ticket immediately.

## Worked Examples

### Example 1: Prompt Protection (`Decompose → Your LLM Node → Rehydrate → Vault Scrub`)

1. **Trigger / Set Node:** Provide confidential input in `{{$json.prompt}}`, for example:
   `"Summarize renewal terms for Alice Johnson (Account ACC-99412, $145,000 ARR)."`
2. **EigenScope (`Decompose`):**
   - **Resource:** `Prompt Separation` · **Operation:** `Decompose`
   - **Text:** `={{ $json.prompt }}` · **Policy Profile:** `LEGAL_CONTRACT_MA_ANALYTICS`
   - Output fields: `{{$json.task_core}}` (safe prompt) and `{{$json.vault_ticket}}` (ephemeral token handle).
3. **Your LLM Node (OpenAI / Anthropic / Ollama / HTTP Request):**
   - Send **only** `={{ $('EigenScope').item.json.task_core }}` to your model.
4. **EigenScope (`Rehydrate`):**
   - **Resource:** `Prompt Separation` · **Operation:** `Rehydrate`
   - **Vault Ticket:** `={{ $('EigenScope').item.json.vault_ticket }}`
   - **Generated Output:** `={{ $json.text }}`
   - Output `{{$json.restored_output}}` contains the complete response with original names and figures restored.
5. *(Optional)* **EigenScope (`Vault Scrub`):** Pass `vault_ticket` if your workflow aborts early before `Rehydrate`.

### Example 2: Two-Axis RAG Prompt-Injection Defense (`RAG Ingest → RAG Retrieve → LLM`)

1. **EigenScope (`RAG Ingest`):** For each retrieved document (`docId`, `title`, `text`), ingest into the ephemeral index.
2. **EigenScope (`RAG Retrieve`):**
   - **Query:** `={{ $json.userQuery }}`
   - **Top K:** `5` (`1–100`) · **Candidate Pool N:** `25` (`1–512`)
   - **SIR Threshold:** `0.35` · **Intent Threshold:** `0.35`
3. Use `{{$json.admitted_context}}` as grounded context for your downstream LLM node and log/alert on `{{$json.quarantined_candidates}}`.

## Security & Product Boundary

- **Customer-Owned AI Calls:** `n8n-nodes-eigenscope` never embeds or executes LLM provider calls. Connect any n8n AI or HTTP node between `Decompose` / `RAG Retrieve` and `Rehydrate`.
- **Contract Headers:** Every request enforces `X-OrthoCore-Contract-Version: 2026-10-18.v1`, lowercase UUIDv7 `X-OrthoCore-Request-Id`, and unique `X-OrthoCore-Idempotency-Key`.

## License

[MIT](LICENSE) — Guardian AI Inc. ([https://eigenscope.guardianai.network](https://eigenscope.guardianai.network))
