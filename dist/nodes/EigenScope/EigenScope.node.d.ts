export declare const N8N_EIGENSCOPE_VERSION = "0.2.19";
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
export interface ExecuteEigenScopeOperationInput {
    operation: EigenScopeOperation;
    endpointUrl?: string;
    bearerToken: string;
    params: Record<string, unknown>;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
    maxRetries?: number;
}
/**
 * Standalone executor for all 5 EigenScope operations (`ragIngest`, `ragRetrieve`,
 * `decompose`, `rehydrate`, `vaultScrub`). Callable both from n8n `execute()` and
 * directly in Node verification tests.
 */
export declare function executeEigenScopeOperation(input: ExecuteEigenScopeOperationInput): Promise<Record<string, unknown>>;
export interface N8nExecuteFunctionsLike {
    getInputData(): Array<{
        json: Record<string, unknown>;
    }>;
    getNodeParameter(name: string, itemIndex: number, fallback?: unknown): unknown;
    getCredentials(name: string): Promise<Record<string, unknown>>;
    continueOnFail(): boolean;
    getNode(): Record<string, unknown>;
}
export declare class EigenScope {
    description: {
        displayName: string;
        name: string;
        icon: {
            light: string;
            dark: string;
        };
        group: string[];
        version: number;
        subtitle: string;
        description: string;
        defaults: {
            name: string;
        };
        inputs: string[];
        outputs: string[];
        credentials: {
            name: string;
            required: boolean;
        }[];
        properties: ({
            displayName: string;
            name: string;
            type: string;
            noDataExpression: boolean;
            options: {
                name: string;
                value: string;
            }[];
            default: string;
            displayOptions?: undefined;
            required?: undefined;
            description?: undefined;
            typeOptions?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            noDataExpression: boolean;
            displayOptions: {
                show: {
                    resource: string[];
                    operation?: undefined;
                };
            };
            options: {
                name: string;
                value: string;
                description: string;
                action: string;
            }[];
            default: string;
            required?: undefined;
            description?: undefined;
            typeOptions?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            default: string;
            required: boolean;
            displayOptions: {
                show: {
                    operation: string[];
                    resource?: undefined;
                };
            };
            description: string;
            noDataExpression?: undefined;
            options?: undefined;
            typeOptions?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            default: string;
            displayOptions: {
                show: {
                    operation: string[];
                    resource?: undefined;
                };
            };
            description: string;
            noDataExpression?: undefined;
            options?: undefined;
            required?: undefined;
            typeOptions?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            typeOptions: {
                rows: number;
                minValue?: undefined;
                maxValue?: undefined;
                numberPrecision?: undefined;
            };
            default: string;
            required: boolean;
            displayOptions: {
                show: {
                    operation: string[];
                    resource?: undefined;
                };
            };
            description: string;
            noDataExpression?: undefined;
            options?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            typeOptions: {
                minValue: number;
                maxValue: number;
                rows?: undefined;
                numberPrecision?: undefined;
            };
            default: number;
            displayOptions: {
                show: {
                    operation: string[];
                    resource?: undefined;
                };
            };
            noDataExpression?: undefined;
            options?: undefined;
            required?: undefined;
            description?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            typeOptions: {
                minValue: number;
                maxValue: number;
                numberPrecision: number;
                rows?: undefined;
            };
            default: number;
            displayOptions: {
                show: {
                    operation: string[];
                    resource?: undefined;
                };
            };
            noDataExpression?: undefined;
            options?: undefined;
            required?: undefined;
            description?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            displayOptions: {
                show: {
                    operation: string[];
                    resource?: undefined;
                };
            };
            options: {
                name: string;
                value: string;
            }[];
            default: string;
            noDataExpression?: undefined;
            required?: undefined;
            description?: undefined;
            typeOptions?: undefined;
        } | {
            displayName: string;
            name: string;
            type: string;
            default: boolean;
            displayOptions: {
                show: {
                    operation: string[];
                    resource?: undefined;
                };
            };
            noDataExpression?: undefined;
            options?: undefined;
            required?: undefined;
            description?: undefined;
            typeOptions?: undefined;
        })[];
    };
    execute(this: N8nExecuteFunctionsLike): Promise<Array<Array<{
        json: Record<string, unknown>;
    }>>>;
}
//# sourceMappingURL=EigenScope.node.d.ts.map