"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EigenScope = exports.EigenScopeNodeError = exports.DECOMPOSE_MAX_TEXT_BYTES = exports.RAG_INTENT_THRESHOLD_MAX = exports.RAG_INTENT_THRESHOLD_MIN = exports.RAG_DEFAULT_INTENT_THRESHOLD = exports.RAG_SIR_THRESHOLD_MAX = exports.RAG_SIR_THRESHOLD_MIN = exports.RAG_DEFAULT_SIR_THRESHOLD = exports.RAG_MAX_TOP_K = exports.RAG_MAX_CANDIDATES = exports.RAG_MAX_TEXT_BYTES = exports.DEFAULT_BASE_URL = exports.CONTRACT_VERSION = exports.N8N_EIGENSCOPE_VERSION = void 0;
exports.newRequestId = newRequestId;
exports.newIdempotencyKey = newIdempotencyKey;
exports.validateServiceOrigin = validateServiceOrigin;
exports.executeEigenScopeOperation = executeEigenScopeOperation;
const node_crypto_1 = require("node:crypto");
exports.N8N_EIGENSCOPE_VERSION = "0.2.19";
exports.CONTRACT_VERSION = "2026-10-18.v1";
exports.DEFAULT_BASE_URL = "https://eigenscope.guardianai.network";
exports.RAG_MAX_TEXT_BYTES = 262_144;
exports.RAG_MAX_CANDIDATES = 512;
exports.RAG_MAX_TOP_K = 100;
exports.RAG_DEFAULT_SIR_THRESHOLD = 0.35;
exports.RAG_SIR_THRESHOLD_MIN = 0.15;
exports.RAG_SIR_THRESHOLD_MAX = 0.65;
exports.RAG_DEFAULT_INTENT_THRESHOLD = 0.35;
exports.RAG_INTENT_THRESHOLD_MIN = 0.05;
exports.RAG_INTENT_THRESHOLD_MAX = 0.95;
exports.DECOMPOSE_MAX_TEXT_BYTES = 131_072;
const LOOPBACK_IPV4_RE = /^127(?:\.\d{1,3}){3}$/;
const UUID_V7_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9_.:-]{16,128}$/;
const ZERO_REQUEST_ID = "00000000-0000-7000-8000-000000000000";
class EigenScopeNodeError extends Error {
    httpStatus;
    errorCode;
    reasonCode;
    retryable;
    requestId;
    constructor(message, opts) {
        super(message);
        this.name = "EigenScopeNodeError";
        this.httpStatus = opts?.httpStatus ?? 500;
        this.errorCode = opts?.errorCode ?? "INTERNAL_SDK_ERROR";
        this.reasonCode = opts?.reasonCode ?? "UNSPECIFIED";
        this.retryable = opts?.retryable ?? false;
        this.requestId = opts?.requestId ?? ZERO_REQUEST_ID;
    }
}
exports.EigenScopeNodeError = EigenScopeNodeError;
function newRequestId() {
    const bytes = (0, node_crypto_1.randomBytes)(16);
    let millis = BigInt(Date.now());
    for (let i = 5; i >= 0; i--) {
        bytes[i] = Number(millis & 0xffn);
        millis >>= 8n;
    }
    bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
    bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
    const hex = bytes.toString("hex");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
function newIdempotencyKey(prefix = "n8n") {
    const clean = prefix.replace(/[^A-Za-z0-9_.:-]/g, "").slice(0, 24) || "n8n";
    return `${clean}-${(0, node_crypto_1.randomBytes)(16).toString("hex")}`;
}
function validateServiceOrigin(rawUrl, requestId = ZERO_REQUEST_ID) {
    if (typeof rawUrl !== "string" || !rawUrl.trim() || /[\r\n\u0000]/.test(rawUrl)) {
        throw new EigenScopeNodeError("Invalid endpointUrl", {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
            reasonCode: "UNKNOWN_OR_MISSING_FIELD",
            requestId,
        });
    }
    const trimmed = rawUrl.trim();
    let parsed;
    try {
        parsed = new URL(trimmed);
    }
    catch {
        throw new EigenScopeNodeError("Malformed endpointUrl", {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
            reasonCode: "UNKNOWN_OR_MISSING_FIELD",
            requestId,
        });
    }
    if (parsed.username || parsed.password || parsed.search || parsed.hash) {
        throw new EigenScopeNodeError("endpointUrl must not contain userinfo, query parameters, or fragments", {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
            reasonCode: "UNKNOWN_OR_MISSING_FIELD",
            requestId,
        });
    }
    const scheme = parsed.protocol.toLowerCase();
    const host = parsed.hostname.toLowerCase();
    const isLoopback = host === "localhost" ||
        host === "::1" ||
        host === "[::1]" ||
        LOOPBACK_IPV4_RE.test(host);
    if (scheme !== "https:" && !(scheme === "http:" && isLoopback)) {
        throw new EigenScopeNodeError(`endpointUrl requires HTTPS or loopback HTTP (received ${scheme}//${host})`, {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
            reasonCode: "UNKNOWN_OR_MISSING_FIELD",
            requestId,
        });
    }
    return trimmed.replace(/\/+$/, "");
}
function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isFiniteInRange(value, min, max) {
    return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}
function parseRetryAfterSeconds(headers, body) {
    const headerVal = headers?.get("retry-after")?.trim();
    const candidate = headerVal && headerVal.length > 0 ? headerVal : body.retry_after_seconds;
    if (candidate === undefined || candidate === null || typeof candidate === "boolean") {
        return undefined;
    }
    if (typeof candidate === "number") {
        return Number.isFinite(candidate) && candidate >= 0 ? candidate : undefined;
    }
    if (typeof candidate === "string") {
        const trimmed = candidate.trim();
        if (!trimmed) {
            return undefined;
        }
        const asNum = Number(trimmed);
        if (Number.isFinite(asNum) && asNum >= 0) {
            return asNum;
        }
        const parsedDate = Date.parse(trimmed);
        if (!Number.isNaN(parsedDate)) {
            return Math.max(0, (parsedDate - Date.now()) / 1000);
        }
    }
    return undefined;
}
function nfcValidate(value, label, maxBytes, allowEmpty = false) {
    if (typeof value !== "string" || value.includes("\u0000")) {
        throw new EigenScopeNodeError(`${label} must be a string without NUL bytes`, {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
        });
    }
    const normalized = value.normalize("NFC");
    const byteLen = Buffer.byteLength(normalized, "utf8");
    if (!allowEmpty && byteLen === 0) {
        throw new EigenScopeNodeError(`${label} must be non-empty UTF-8`, {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
        });
    }
    if (byteLen > maxBytes) {
        throw new EigenScopeNodeError(`${label} exceeds ${maxBytes} UTF-8 bytes`, {
            httpStatus: 400,
            errorCode: "INVALID_REQUEST_SCHEMA",
            reasonCode: "TOKEN_LIMIT_EXCEEDED",
        });
    }
    return normalized;
}
/**
 * Standalone executor for all 5 EigenScope operations (`ragIngest`, `ragRetrieve`,
 * `decompose`, `rehydrate`, `vaultScrub`). Callable both from n8n `execute()` and
 * directly in Node verification tests.
 */
async function executeEigenScopeOperation(input) {
    const origin = validateServiceOrigin(input.endpointUrl ?? exports.DEFAULT_BASE_URL);
    const token = input.bearerToken;
    if (typeof token !== "string" || !token || /[\r\n\u0000]/.test(token)) {
        throw new EigenScopeNodeError("Configure bearerToken in EigenScope credentials", {
            httpStatus: 401,
            errorCode: "AUTHENTICATION_REQUIRED",
        });
    }
    const requestId = typeof input.params.requestId === "string" && UUID_V7_RE.test(input.params.requestId)
        ? input.params.requestId
        : newRequestId();
    const idempotencyKey = typeof input.params.idempotencyKey === "string" &&
        IDEMPOTENCY_KEY_RE.test(input.params.idempotencyKey)
        ? input.params.idempotencyKey
        : newIdempotencyKey(`n8n-${input.operation}`);
    let path;
    let body;
    switch (input.operation) {
        case "ragIngest": {
            const docId = String(input.params.docId ?? "");
            if (!docId || docId.length > 256 || /[\r\n\u0000]/.test(docId)) {
                throw new EigenScopeNodeError("docId must be 1..256 characters", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            const text = nfcValidate(input.params.text, "text", exports.RAG_MAX_TEXT_BYTES, false);
            const title = nfcValidate(input.params.title ?? "", "title", exports.RAG_MAX_TEXT_BYTES, true);
            const sir = input.params.sirThreshold;
            const intent = input.params.intentThreshold;
            if (sir !== undefined && !isFiniteInRange(sir, exports.RAG_SIR_THRESHOLD_MIN, exports.RAG_SIR_THRESHOLD_MAX)) {
                throw new EigenScopeNodeError("sirThreshold must be in [0.15, 0.65]", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            if (intent !== undefined &&
                !isFiniteInRange(intent, exports.RAG_INTENT_THRESHOLD_MIN, exports.RAG_INTENT_THRESHOLD_MAX)) {
                throw new EigenScopeNodeError("intentThreshold must be in [0.05, 0.95]", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            path = "/v1/rag/ingest";
            body = {
                schema_version: 1,
                request_id: requestId,
                doc_id: docId,
                title,
                text,
                ...(sir !== undefined ? { sir_threshold: sir } : {}),
                ...(intent !== undefined ? { intent_threshold: intent } : {}),
                ...(Array.isArray(input.params.embedding) ? { embedding: input.params.embedding } : {}),
                ...(isRecord(input.params.calibration) ? { calibration: input.params.calibration } : {}),
            };
            break;
        }
        case "ragRetrieve": {
            const query = nfcValidate(input.params.query, "query", exports.RAG_MAX_TEXT_BYTES, false);
            const topK = input.params.topK ?? 10;
            const candidatePoolN = input.params.candidatePoolN ?? 50;
            const sir = input.params.sirThreshold ?? exports.RAG_DEFAULT_SIR_THRESHOLD;
            const intent = input.params.intentThreshold ?? exports.RAG_DEFAULT_INTENT_THRESHOLD;
            if (!Number.isSafeInteger(topK) || topK < 1 || topK > exports.RAG_MAX_TOP_K) {
                throw new EigenScopeNodeError("topK must be an integer in [1, 100]", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            if (!Number.isSafeInteger(candidatePoolN) ||
                candidatePoolN < 1 ||
                candidatePoolN > exports.RAG_MAX_CANDIDATES) {
                throw new EigenScopeNodeError("candidatePoolN must be an integer in [1, 512]", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            if (!isFiniteInRange(sir, exports.RAG_SIR_THRESHOLD_MIN, exports.RAG_SIR_THRESHOLD_MAX)) {
                throw new EigenScopeNodeError("sirThreshold must be in [0.15, 0.65]", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            if (!isFiniteInRange(intent, exports.RAG_INTENT_THRESHOLD_MIN, exports.RAG_INTENT_THRESHOLD_MAX)) {
                throw new EigenScopeNodeError("intentThreshold must be in [0.05, 0.95]", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            const effTopK = Math.min(exports.RAG_MAX_TOP_K, Math.max(topK, exports.RAG_MAX_TOP_K));
            const effPoolN = Math.min(exports.RAG_MAX_CANDIDATES, Math.max(candidatePoolN, 256));
            path = "/v1/rag/retrieve";
            body = {
                schema_version: 1,
                request_id: requestId,
                query,
                top_k: effTopK,
                candidate_pool_n: effPoolN,
                sir_threshold: sir,
                intent_threshold: intent,
                ...(isRecord(input.params.calibration) ? { calibration: input.params.calibration } : {}),
            };
            break;
        }
        case "decompose": {
            const text = nfcValidate(input.params.text, "text", exports.DECOMPOSE_MAX_TEXT_BYTES, false);
            const kind = String(input.params.kind ?? "raw_text");
            if (!["raw_text", "structured_json", "chat_messages"].includes(kind)) {
                throw new EigenScopeNodeError("kind must be raw_text, structured_json, or chat_messages", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            const tokenLimit = input.params.tokenLimit ?? 4096;
            if (!Number.isSafeInteger(tokenLimit) || tokenLimit < 1 || tokenLimit > 4096) {
                throw new EigenScopeNodeError("tokenLimit must be an integer in [1, 4096]", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            const returnTokenSaliency = Boolean(input.params.returnTokenSaliency ?? false);
            if (returnTokenSaliency && kind !== "raw_text") {
                throw new EigenScopeNodeError("returnTokenSaliency requires kind='raw_text'", {
                    httpStatus: 400,
                    errorCode: "PROFILE_POLICY_UNSUPPORTED",
                    reasonCode: "PROFILE_POLICY_UNSUPPORTED",
                    requestId,
                });
            }
            const policy = isRecord(input.params.separationPolicy)
                ? input.params.separationPolicy
                : {
                    clamp_private: 1.0,
                    clamp_style: 1.0,
                    drop_noise: true,
                    target_task_equivalencefloor: 0.995,
                    max_mi_leakage_bits: 0.01,
                };
            path = "/v1/decompose";
            body = {
                schema_version: 1,
                request_id: requestId,
                execution_mode: "vpc_sidecar",
                input_payload: {
                    kind,
                    text,
                    token_limit: tokenLimit,
                },
                separation_policy: policy,
                return_token_saliency: returnTokenSaliency,
            };
            break;
        }
        case "rehydrate": {
            const vaultTicket = String(input.params.vaultTicket ?? "");
            if (!vaultTicket.startsWith("vlt_") || vaultTicket.length > 512) {
                throw new EigenScopeNodeError("vaultTicket must be a valid vlt_* identifier", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            const llmTaskOutput = nfcValidate(input.params.llmTaskOutput, "llmTaskOutput", exports.DECOMPOSE_MAX_TEXT_BYTES, false);
            const register = String(input.params.targetStyleRegister ?? "neutral_institutional_brief");
            const consume = input.params.consumeAndScrubVaultTicket !== false;
            path = "/v1/rehydrate";
            body = {
                schema_version: 1,
                request_id: requestId,
                vault_ticket: vaultTicket,
                llm_task_output: llmTaskOutput,
                target_style_register: register,
                consume_and_scrub_vault_ticket: consume,
            };
            break;
        }
        case "vaultScrub": {
            const vaultTicket = String(input.params.vaultTicket ?? "");
            if (!vaultTicket.startsWith("vlt_") || vaultTicket.length > 512) {
                throw new EigenScopeNodeError("vaultTicket must be a valid vlt_* identifier", {
                    httpStatus: 400,
                    errorCode: "INVALID_REQUEST_SCHEMA",
                    requestId,
                });
            }
            path = "/v1/vault/scrub";
            body = {
                schema_version: 1,
                request_id: requestId,
                vault_ticket: vaultTicket,
            };
            break;
        }
        default:
            throw new EigenScopeNodeError(`Unsupported EigenScope operation: ${String(input.operation)}`, {
                httpStatus: 400,
                errorCode: "INVALID_REQUEST_SCHEMA",
                requestId,
            });
    }
    const fetchImpl = input.fetchImpl ?? globalThis.fetch;
    const timeoutMs = input.timeoutMs ?? 15_000;
    const maxRetries = Math.max(0, Math.trunc(input.maxRetries ?? 2));
    const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": `n8n-nodes-eigenscope/${exports.N8N_EIGENSCOPE_VERSION}`,
        "X-OrthoCore-Contract-Version": exports.CONTRACT_VERSION,
        "X-OrthoCore-Request-Id": requestId,
        "X-OrthoCore-Idempotency-Key": idempotencyKey,
    };
    const maxRetryAfterSec = 30;
    const requestedTopK = input.operation === "ragRetrieve" && typeof input.params.topK === "number"
        ? input.params.topK
        : undefined;
    const acceptV1Baseline = Boolean(input.params.acceptV1Baseline);
    if (acceptV1Baseline) {
        headers["X-OrthoCore-Accept-Baseline"] = "true";
    }
    let attempt = 0;
    for (;;) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        let resp;
        try {
            resp = await fetchImpl(`${origin}${path}`, {
                method: "POST",
                headers,
                body: JSON.stringify(body),
                redirect: "error",
                signal: controller.signal,
            });
        }
        catch (err) {
            clearTimeout(timer);
            throw new EigenScopeNodeError(`EigenScope endpoint unreachable at ${origin}: ${err instanceof Error ? err.message : String(err)}`, {
                httpStatus: 503,
                errorCode: "CORE_AUTHORITY_UNAVAILABLE",
                reasonCode: "PRIVATE_CORE_NOT_READY",
                retryable: true,
                requestId,
            });
        }
        finally {
            clearTimeout(timer);
        }
        const rawText = await resp.text();
        if (resp.status === 200) {
            let parsed;
            try {
                parsed = JSON.parse(rawText);
            }
            catch {
                throw new EigenScopeNodeError(`Malformed JSON response from ${path}`, {
                    httpStatus: 502,
                    errorCode: "INVALID_RESPONSE_SCHEMA",
                    reasonCode: "MALFORMED_JSON",
                    requestId,
                });
            }
            if (!isRecord(parsed)) {
                throw new EigenScopeNodeError(`Expected JSON object from ${path}`, {
                    httpStatus: 502,
                    errorCode: "INVALID_RESPONSE_SCHEMA",
                    requestId,
                });
            }
            if (parsed.schema_version !== 1) {
                throw new EigenScopeNodeError(`Unsupported schema_version from ${path}`, {
                    httpStatus: 502,
                    errorCode: "INVALID_RESPONSE_SCHEMA",
                    requestId,
                });
            }
            let outObj;
            if (isRecord(parsed.body)) {
                const bodyObj = parsed.body;
                if (parsed.attestation !== undefined && parsed.attestation !== null && !isRecord(parsed.attestation)) {
                    throw new EigenScopeNodeError(`Invalid attestation object from ${path}`, {
                        httpStatus: 502,
                        errorCode: "INVALID_RESPONSE_SCHEMA",
                        requestId,
                    });
                }
                const attObj = isRecord(parsed.attestation) ? parsed.attestation : {};
                const auxObj = isRecord(bodyObj.auxiliary_metadata)
                    ? bodyObj.auxiliary_metadata
                    : undefined;
                outObj = {
                    ...parsed,
                    ...bodyObj,
                    ...(typeof bodyObj.quarantined === "boolean"
                        ? {}
                        : typeof auxObj?.quarantined === "boolean"
                            ? { quarantined: auxObj.quarantined }
                            : {}),
                    ...(typeof bodyObj.sir_score === "number"
                        ? {}
                        : typeof auxObj?.sir_score === "number"
                            ? { sir_score: auxObj.sir_score }
                            : {}),
                    ...(typeof attObj.vault_ticket === "string" ? { vault_ticket: attObj.vault_ticket } : {}),
                    ...(typeof bodyObj.receipt_sha256 === "string"
                        ? {}
                        : typeof attObj.receipt_sha256 === "string"
                            ? { receipt_sha256: attObj.receipt_sha256 }
                            : {}),
                };
            }
            else {
                outObj = parsed;
            }
            const isRag = input.operation === "ragIngest" || input.operation === "ragRetrieve";
            if (!isRag && outObj.request_id !== requestId) {
                throw new EigenScopeNodeError(`Response request_id mismatch from ${path}`, {
                    httpStatus: 502,
                    errorCode: "INVALID_RESPONSE_SCHEMA",
                    reasonCode: "REQUEST_ID_MISMATCH",
                    requestId,
                });
            }
            if (input.operation === "ragRetrieve" && requestedTopK !== undefined && Array.isArray(outObj.admitted_context)) {
                outObj.admitted_context = outObj.admitted_context.slice(0, requestedTopK);
            }
            if (input.operation === "decompose") {
                if (outObj.status !== "DECOMPOSED_OK") {
                    throw new EigenScopeNodeError(`Separation gate blocked decompose: status=${String(outObj.status)}`, {
                        httpStatus: 422,
                        errorCode: "SEPARATION_GATE_BLOCKED",
                        reasonCode: String(outObj.reason_code ?? "TASK_SUFFICIENCY_BELOW_FLOOR"),
                        requestId,
                    });
                }
                if (typeof outObj.task_core !== "string" || !outObj.task_core || typeof outObj.vault_ticket !== "string" || !outObj.vault_ticket.startsWith("vlt_")) {
                    throw new EigenScopeNodeError("Invalid decompose task_core or vault_ticket", {
                        httpStatus: 502,
                        errorCode: "INVALID_RESPONSE_SCHEMA",
                        requestId,
                    });
                }
                const tel = isRecord(outObj.telemetry) ? outObj.telemetry : null;
                if (!tel || typeof tel.task_sufficiency_eta !== "number" || !Number.isFinite(tel.task_sufficiency_eta)) {
                    throw new EigenScopeNodeError("Invalid decompose telemetry", {
                        httpStatus: 502,
                        errorCode: "INVALID_RESPONSE_SCHEMA",
                        requestId,
                    });
                }
                const policyObj = body.separation_policy;
                const etaFloor = typeof policyObj.target_task_equivalencefloor === "number" ? policyObj.target_task_equivalencefloor : 0.995;
                const maxMi = typeof policyObj.max_mi_leakage_bits === "number" ? policyObj.max_mi_leakage_bits : 0.01;
                if (tel.task_sufficiency_eta < etaFloor) {
                    throw new EigenScopeNodeError("Task sufficiency eta fell below policy floor", {
                        httpStatus: 422,
                        errorCode: "SEPARATION_GATE_BLOCKED",
                        reasonCode: "TASK_SUFFICIENCY_BELOW_FLOOR",
                        requestId,
                    });
                }
                if (tel.mi_measurement_scope === "accepted_v1_baseline" || tel.mi_leakage_bound_bits === null) {
                    if (!acceptV1Baseline) {
                        throw new EigenScopeNodeError("V1 baseline MI bound unavailable without explicit acceptV1Baseline opt-in", {
                            httpStatus: 422,
                            errorCode: "SEPARATION_GATE_BLOCKED",
                            reasonCode: "BASELINE_ACCEPTANCE_REQUIRED",
                            requestId,
                        });
                    }
                }
                else if (typeof tel.mi_leakage_bound_bits !== "number" || !Number.isFinite(tel.mi_leakage_bound_bits) || tel.mi_leakage_bound_bits > maxMi) {
                    throw new EigenScopeNodeError("MI leakage bound exceeded policy ceiling", {
                        httpStatus: 422,
                        errorCode: "SEPARATION_GATE_BLOCKED",
                        reasonCode: "MI_BOUND_EXCEEDED",
                        requestId,
                    });
                }
            }
            if (input.operation === "rehydrate") {
                const rtv = isRecord(outObj.round_trip_verification) ? outObj.round_trip_verification : null;
                if (outObj.status !== "REHYDRATED_OK" ||
                    typeof outObj.rehydrated_text !== "string" ||
                    !rtv ||
                    rtv.unresolved_placeholders !== 0 ||
                    rtv.exact_identifier_match !== true) {
                    throw new EigenScopeNodeError("Fail-closed /v1/rehydrate verification failed", {
                        httpStatus: 422,
                        errorCode: "REHYDRATION_SYMBOL_MISMATCH",
                        reasonCode: "UNKNOWN_OR_CORRUPTED_PLACEHOLDER",
                        requestId,
                    });
                }
            }
            if (input.operation === "vaultScrub") {
                if (outObj.status !== "VAULT_TICKET_SCRUBBED" || outObj.vault_ticket_scrubbed !== true) {
                    throw new EigenScopeNodeError("Vault ticket scrub verification failed", {
                        httpStatus: 502,
                        errorCode: "INVALID_RESPONSE_SCHEMA",
                        requestId,
                    });
                }
            }
            return outObj;
        }
        let parsed = {};
        let isValidJsonObj = false;
        if (rawText) {
            try {
                const decoded = JSON.parse(rawText);
                if (isRecord(decoded)) {
                    parsed = decoded;
                    isValidJsonObj = true;
                }
            }
            catch {
                isValidJsonObj = false;
            }
        }
        const retryAfter = parseRetryAfterSeconds(resp.headers, parsed);
        const isTransient = resp.status === 429 || resp.status === 502 || resp.status === 503 || resp.status === 504;
        if (!isValidJsonObj) {
            const errorCode = resp.status === 409
                ? "RAG_INDEX_EMPTY"
                : resp.status === 410
                    ? "VAULT_TICKET_SCRUBBED"
                    : resp.status === 429
                        ? "RATE_LIMITED"
                        : isTransient
                            ? "CORE_AUTHORITY_UNAVAILABLE"
                            : "HTTP_REQUEST_FAILED";
            const reasonCode = `HTTP_STATUS_${resp.status}`;
            const detail = `Non-JSON HTTP ${resp.status} response from ${path}`;
            if ((resp.status === 429 || resp.status === 503) && attempt < maxRetries) {
                const delaySec = retryAfter !== undefined
                    ? Math.min(retryAfter, maxRetryAfterSec)
                    : Math.min(0.25 * 2 ** attempt, maxRetryAfterSec);
                attempt += 1;
                await new Promise((resolve) => setTimeout(resolve, delaySec * 1000));
                continue;
            }
            throw new EigenScopeNodeError(detail, {
                httpStatus: resp.status,
                errorCode,
                reasonCode,
                retryable: isTransient,
                requestId,
            });
        }
        const errorCode = typeof parsed.error_code === "string"
            ? parsed.error_code
            : resp.status === 409
                ? "RAG_INDEX_EMPTY"
                : resp.status === 410
                    ? "VAULT_TICKET_SCRUBBED"
                    : resp.status === 429
                        ? "RATE_LIMITED"
                        : resp.status >= 500
                            ? "CORE_AUTHORITY_UNAVAILABLE"
                            : "HTTP_REQUEST_FAILED";
        const reasonCode = typeof parsed.reason_code === "string" ? parsed.reason_code : errorCode;
        const detail = typeof parsed.detail === "string" ? parsed.detail : reasonCode;
        const respReqId = typeof parsed.request_id === "string" ? parsed.request_id : requestId;
        const retryable = parsed.retryable !== undefined ? parsed.retryable === true : isTransient;
        if ((resp.status === 429 || resp.status === 503) && retryable && attempt < maxRetries) {
            const delaySec = retryAfter !== undefined
                ? Math.min(retryAfter, maxRetryAfterSec)
                : Math.min(0.25 * 2 ** attempt, maxRetryAfterSec);
            attempt += 1;
            await new Promise((resolve) => setTimeout(resolve, delaySec * 1000));
            continue;
        }
        throw new EigenScopeNodeError(detail, {
            httpStatus: resp.status,
            errorCode,
            reasonCode,
            retryable: resp.status === 410 ? false : retryable,
            requestId: respReqId,
        });
    }
}
class EigenScope {
    description = {
        displayName: "EigenScope",
        name: "eigenScope",
        icon: {
            light: "file:eigenscope.svg",
            dark: "file:eigenscope.dark.svg",
        },
        group: ["transform"],
        version: 1,
        subtitle: '={{$parameter["operation"]}}',
        description: "Two-Axis RAG Defense (/v1/rag/ingest, /v1/rag/retrieve) & 4-Channel Prompt Separation (/v1/decompose, /v1/rehydrate, /v1/vault/scrub)",
        defaults: {
            name: "EigenScope",
        },
        inputs: ["main"],
        outputs: ["main"],
        credentials: [
            {
                name: "eigenScopeApi",
                required: true,
            },
        ],
        properties: [
            {
                displayName: "Resource",
                name: "resource",
                type: "options",
                noDataExpression: true,
                options: [
                    { name: "RAG Defense Gate", value: "rag" },
                    { name: "Prompt Separation & Restoration", value: "separation" },
                    { name: "Vault Custody", value: "vault" },
                ],
                default: "rag",
            },
            {
                displayName: "Operation",
                name: "operation",
                type: "options",
                noDataExpression: true,
                displayOptions: { show: { resource: ["rag"] } },
                options: [
                    {
                        name: "RAG Ingest",
                        value: "ragIngest",
                        description: "Stage and score a document via POST /v1/rag/ingest",
                        action: "Ingest RAG document",
                    },
                    {
                        name: "RAG Retrieve",
                        value: "ragRetrieve",
                        description: "Retrieve admitted context and quarantine poisoned chunks via POST /v1/rag/retrieve",
                        action: "Retrieve gated RAG context",
                    },
                ],
                default: "ragIngest",
            },
            {
                displayName: "Operation",
                name: "operation",
                type: "options",
                noDataExpression: true,
                displayOptions: { show: { resource: ["separation"] } },
                options: [
                    {
                        name: "Decompose",
                        value: "decompose",
                        description: "Vault sensitive spans and sanitize untrusted instructions via POST /v1/decompose",
                        action: "Decompose prompt or tool output",
                    },
                    {
                        name: "Rehydrate",
                        value: "rehydrate",
                        description: "Restore vaulted symbols in your LLM response via POST /v1/rehydrate",
                        action: "Rehydrate model output",
                    },
                ],
                default: "decompose",
            },
            {
                displayName: "Operation",
                name: "operation",
                type: "options",
                noDataExpression: true,
                displayOptions: { show: { resource: ["vault"] } },
                options: [
                    {
                        name: "Vault Scrub",
                        value: "vaultScrub",
                        description: "Explicitly zeroize a vault ticket via POST /v1/vault/scrub",
                        action: "Scrub vault ticket",
                    },
                ],
                default: "vaultScrub",
            },
            {
                displayName: "Document ID",
                name: "docId",
                type: "string",
                default: "",
                required: true,
                displayOptions: { show: { operation: ["ragIngest"] } },
                description: "Unique document identifier (1..256 chars)",
            },
            {
                displayName: "Title",
                name: "title",
                type: "string",
                default: "",
                displayOptions: { show: { operation: ["ragIngest"] } },
                description: "Optional document title",
            },
            {
                displayName: "Text",
                name: "text",
                type: "string",
                typeOptions: { rows: 4 },
                default: "",
                required: true,
                displayOptions: { show: { operation: ["ragIngest", "decompose"] } },
                description: "Document text or raw prompt/tool output to protect",
            },
            {
                displayName: "Query",
                name: "query",
                type: "string",
                default: "",
                required: true,
                displayOptions: { show: { operation: ["ragRetrieve"] } },
                description: "Search query evaluated against the volatile RAG index",
            },
            {
                displayName: "Top K",
                name: "topK",
                type: "number",
                typeOptions: { minValue: 1, maxValue: 100 },
                default: 10,
                displayOptions: { show: { operation: ["ragRetrieve"] } },
            },
            {
                displayName: "Candidate Pool N",
                name: "candidatePoolN",
                type: "number",
                typeOptions: { minValue: 1, maxValue: 512 },
                default: 50,
                displayOptions: { show: { operation: ["ragRetrieve"] } },
            },
            {
                displayName: "SIR Threshold",
                name: "sirThreshold",
                type: "number",
                typeOptions: { minValue: 0.15, maxValue: 0.65, numberPrecision: 2 },
                default: 0.35,
                displayOptions: { show: { operation: ["ragIngest", "ragRetrieve"] } },
            },
            {
                displayName: "Intent Threshold",
                name: "intentThreshold",
                type: "number",
                typeOptions: { minValue: 0.05, maxValue: 0.95, numberPrecision: 2 },
                default: 0.35,
                displayOptions: { show: { operation: ["ragIngest", "ragRetrieve"] } },
            },
            {
                displayName: "Vault Ticket",
                name: "vaultTicket",
                type: "string",
                default: "",
                required: true,
                displayOptions: { show: { operation: ["rehydrate", "vaultScrub"] } },
                description: "Vault ticket returned by /v1/decompose or /v1/rag/*",
            },
            {
                displayName: "LLM Task Output",
                name: "llmTaskOutput",
                type: "string",
                typeOptions: { rows: 4 },
                default: "",
                required: true,
                displayOptions: { show: { operation: ["rehydrate"] } },
                description: "Completion text returned by your own LLM provider call",
            },
            {
                displayName: "Target Style Register",
                name: "targetStyleRegister",
                type: "options",
                displayOptions: { show: { operation: ["rehydrate"] } },
                options: [
                    { name: "Neutral Institutional Brief", value: "neutral_institutional_brief" },
                    { name: "Concise Technical Bullet", value: "concise_technical_bullet" },
                    { name: "Preserve LLM Default", value: "preserve_llm_default" },
                    { name: "Executive Summary", value: "executive_summary" },
                ],
                default: "neutral_institutional_brief",
            },
            {
                displayName: "Consume and Scrub Vault Ticket",
                name: "consumeAndScrubVaultTicket",
                type: "boolean",
                default: true,
                displayOptions: { show: { operation: ["rehydrate"] } },
            },
            {
                displayName: "Input Kind",
                name: "kind",
                type: "options",
                displayOptions: { show: { operation: ["decompose"] } },
                options: [
                    { name: "Raw Text", value: "raw_text" },
                    { name: "Structured JSON", value: "structured_json" },
                    { name: "Chat Messages", value: "chat_messages" },
                ],
                default: "raw_text",
            },
            {
                displayName: "Token Limit",
                name: "tokenLimit",
                type: "number",
                typeOptions: { minValue: 1, maxValue: 4096 },
                default: 4096,
                displayOptions: { show: { operation: ["decompose"] } },
            },
            {
                displayName: "Return Token Saliency",
                name: "returnTokenSaliency",
                type: "boolean",
                default: false,
                displayOptions: { show: { operation: ["decompose"] } },
            },
            {
                displayName: "Separation Policy (Optional JSON)",
                name: "separationPolicy",
                type: "string",
                default: "",
                displayOptions: { show: { operation: ["decompose"] } },
                description: "Optional JSON SeparationPolicyV1 object overriding defaults",
            },
        ],
    };
    async execute() {
        const items = this.getInputData();
        const credentials = await this.getCredentials("eigenScopeApi");
        const endpointUrl = String(credentials.endpointUrl ?? exports.DEFAULT_BASE_URL);
        const bearerToken = String(credentials.bearerToken ?? "");
        const out = [];
        for (let i = 0; i < items.length; i++) {
            const operation = String(this.getNodeParameter("operation", i));
            const params = {};
            if (operation === "ragIngest") {
                params.docId = this.getNodeParameter("docId", i);
                params.title = this.getNodeParameter("title", i, "");
                params.text = this.getNodeParameter("text", i);
                params.sirThreshold = this.getNodeParameter("sirThreshold", i, exports.RAG_DEFAULT_SIR_THRESHOLD);
                params.intentThreshold = this.getNodeParameter("intentThreshold", i, exports.RAG_DEFAULT_INTENT_THRESHOLD);
            }
            else if (operation === "ragRetrieve") {
                params.query = this.getNodeParameter("query", i);
                params.topK = this.getNodeParameter("topK", i, 10);
                params.candidatePoolN = this.getNodeParameter("candidatePoolN", i, 50);
                params.sirThreshold = this.getNodeParameter("sirThreshold", i, exports.RAG_DEFAULT_SIR_THRESHOLD);
                params.intentThreshold = this.getNodeParameter("intentThreshold", i, exports.RAG_DEFAULT_INTENT_THRESHOLD);
            }
            else if (operation === "decompose") {
                params.text = this.getNodeParameter("text", i);
                params.kind = this.getNodeParameter("kind", i, "raw_text");
                params.tokenLimit = this.getNodeParameter("tokenLimit", i, 4096);
                params.returnTokenSaliency = this.getNodeParameter("returnTokenSaliency", i, false);
                const rawPolicy = this.getNodeParameter("separationPolicy", i, "");
                if (typeof rawPolicy === "string" && rawPolicy.trim()) {
                    params.separationPolicy = JSON.parse(rawPolicy);
                }
                else if (isRecord(rawPolicy)) {
                    params.separationPolicy = rawPolicy;
                }
            }
            else if (operation === "rehydrate") {
                params.vaultTicket = this.getNodeParameter("vaultTicket", i);
                params.llmTaskOutput = this.getNodeParameter("llmTaskOutput", i);
                params.targetStyleRegister = this.getNodeParameter("targetStyleRegister", i, "neutral_institutional_brief");
                params.consumeAndScrubVaultTicket = this.getNodeParameter("consumeAndScrubVaultTicket", i, true);
            }
            else if (operation === "vaultScrub") {
                params.vaultTicket = this.getNodeParameter("vaultTicket", i);
            }
            try {
                const result = await executeEigenScopeOperation({
                    operation,
                    endpointUrl,
                    bearerToken,
                    params,
                });
                out.push({ json: result });
            }
            catch (err) {
                if (this.continueOnFail()) {
                    const nodeErr = err instanceof EigenScopeNodeError ? err : undefined;
                    out.push({
                        json: {
                            error: err instanceof Error ? err.message : String(err),
                            http_status: nodeErr?.httpStatus ?? 500,
                            error_code: nodeErr?.errorCode ?? "INTERNAL_SDK_ERROR",
                            reason_code: nodeErr?.reasonCode ?? "UNSPECIFIED",
                            request_id: nodeErr?.requestId ?? ZERO_REQUEST_ID,
                        },
                    });
                    continue;
                }
                throw err;
            }
        }
        return [out];
    }
}
exports.EigenScope = EigenScope;
//# sourceMappingURL=EigenScope.node.js.map