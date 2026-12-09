export declare const N8N_EIGENSCOPE_VERSION = "0.2.26";
export declare const CONTRACT_VERSION = "2026-10-18.v1";
export declare const DEFAULT_BASE_URL = "https://eigenscope.guardianai.network";
export declare const RAG_MAX_TEXT_BYTES = 262144;
export declare const RAG_MAX_CANDIDATES = 512;
export declare const RAG_MAX_TOP_K = 100;
export declare const RAG_DEFAULT_SIR_THRESHOLD = 0.35;
export declare const RAG_SIR_THRESHOLD_MIN = 0.15;
export declare const RAG_SIR_THRESHOLD_MAX = 0.65;
export declare const RAG_DEFAULT_INTENT_THRESHOLD = 0.35;
export declare const RAG_INTENT_THRESHOLD_MIN = 0.05;
export declare const RAG_INTENT_THRESHOLD_MAX = 0.95;
export declare const DECOMPOSE_MAX_TEXT_BYTES = 131072;
export declare const ZERO_REQUEST_ID = "00000000-0000-7000-8000-000000000000";
export type EigenScopeOperation = "ragIngest" | "ragRetrieve" | "decompose" | "rehydrate" | "vaultScrub";
export declare class EigenScopeNodeError extends Error {
    readonly httpStatus: number;
    readonly errorCode: string;
    readonly reasonCode: string;
    readonly retryable: boolean;
    readonly requestId: string;
    constructor(message: string, opts?: {
        httpStatus?: number;
        errorCode?: string;
        reasonCode?: string;
        retryable?: boolean;
        requestId?: string;
    });
}
export declare function newRequestId(): string;
export declare function newIdempotencyKey(prefix?: string): string;
export declare function validateServiceOrigin(rawUrl: string, requestId?: string): string;
export declare function isRecord(value: unknown): value is Record<string, unknown>;
export interface EigenScopeHttpRequest {
    method: "POST";
    url: string;
    headers: Record<string, string>;
    body: string;
    timeoutMs: number;
}
export interface EigenScopeHttpResponse {
    statusCode: number;
    headers?: Record<string, string | string[] | undefined>;
    body: unknown;
}
export type EigenScopeHttpRequestImpl = (req: EigenScopeHttpRequest) => Promise<EigenScopeHttpResponse>;
export interface ExecuteEigenScopeOperationInput {
    operation: EigenScopeOperation;
    endpointUrl?: string;
    bearerToken?: string;
    attachAuthHeader?: boolean;
    params: Record<string, unknown>;
    httpRequestImpl?: EigenScopeHttpRequestImpl;
    sleepImpl?: (ms: number) => Promise<void>;
    timeoutMs?: number;
    maxRetries?: number;
}
/**
 * Standalone executor for all 5 EigenScope operations (`ragIngest`, `ragRetrieve`,
 * `decompose`, `rehydrate`, `vaultScrub`). Invoked from n8n `execute()` via
 * `this.helpers.httpRequestWithAuthentication` or in tests with a custom HTTP adapter.
 */
export declare function executeEigenScopeOperation(input: ExecuteEigenScopeOperationInput): Promise<Record<string, unknown>>;
//# sourceMappingURL=eigenScopeClient.d.ts.map