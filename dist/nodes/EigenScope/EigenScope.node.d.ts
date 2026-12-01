import type { IExecuteFunctions, INodeExecutionData } from "n8n-workflow";
import { CONTRACT_VERSION, DECOMPOSE_MAX_TEXT_BYTES, DEFAULT_BASE_URL, EigenScopeNodeError, N8N_EIGENSCOPE_VERSION, RAG_DEFAULT_INTENT_THRESHOLD, RAG_DEFAULT_SIR_THRESHOLD, RAG_INTENT_THRESHOLD_MAX, RAG_INTENT_THRESHOLD_MIN, RAG_MAX_CANDIDATES, RAG_MAX_TEXT_BYTES, RAG_MAX_TOP_K, RAG_SIR_THRESHOLD_MAX, RAG_SIR_THRESHOLD_MIN, executeEigenScopeOperation, newIdempotencyKey, newRequestId, validateServiceOrigin } from "./eigenScopeClient";
export { CONTRACT_VERSION, DECOMPOSE_MAX_TEXT_BYTES, DEFAULT_BASE_URL, EigenScopeNodeError, N8N_EIGENSCOPE_VERSION, RAG_DEFAULT_INTENT_THRESHOLD, RAG_DEFAULT_SIR_THRESHOLD, RAG_INTENT_THRESHOLD_MAX, RAG_INTENT_THRESHOLD_MIN, RAG_MAX_CANDIDATES, RAG_MAX_TEXT_BYTES, RAG_MAX_TOP_K, RAG_SIR_THRESHOLD_MAX, RAG_SIR_THRESHOLD_MIN, executeEigenScopeOperation, newIdempotencyKey, newRequestId, validateServiceOrigin, };
export type { EigenScopeOperation, ExecuteEigenScopeOperationInput } from "./eigenScopeClient";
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
    execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
}
//# sourceMappingURL=EigenScope.node.d.ts.map