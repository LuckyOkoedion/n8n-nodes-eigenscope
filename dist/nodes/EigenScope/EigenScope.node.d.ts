import type { IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from "n8n-workflow";
import { CONTRACT_VERSION, DECOMPOSE_MAX_TEXT_BYTES, DEFAULT_BASE_URL, EigenScopeNodeError, N8N_EIGENSCOPE_VERSION, RAG_DEFAULT_INTENT_THRESHOLD, RAG_DEFAULT_SIR_THRESHOLD, RAG_INTENT_THRESHOLD_MAX, RAG_INTENT_THRESHOLD_MIN, RAG_MAX_CANDIDATES, RAG_MAX_TEXT_BYTES, RAG_MAX_TOP_K, RAG_SIR_THRESHOLD_MAX, RAG_SIR_THRESHOLD_MIN, executeEigenScopeOperation, newIdempotencyKey, newRequestId, validateServiceOrigin } from "./eigenScopeClient";
export { CONTRACT_VERSION, DECOMPOSE_MAX_TEXT_BYTES, DEFAULT_BASE_URL, EigenScopeNodeError, N8N_EIGENSCOPE_VERSION, RAG_DEFAULT_INTENT_THRESHOLD, RAG_DEFAULT_SIR_THRESHOLD, RAG_INTENT_THRESHOLD_MAX, RAG_INTENT_THRESHOLD_MIN, RAG_MAX_CANDIDATES, RAG_MAX_TEXT_BYTES, RAG_MAX_TOP_K, RAG_SIR_THRESHOLD_MAX, RAG_SIR_THRESHOLD_MIN, executeEigenScopeOperation, newIdempotencyKey, newRequestId, validateServiceOrigin, };
export type { EigenScopeHttpRequest, EigenScopeHttpRequestImpl, EigenScopeHttpResponse, EigenScopeOperation, ExecuteEigenScopeOperationInput, } from "./eigenScopeClient";
export declare class EigenScope implements INodeType {
    description: INodeTypeDescription;
    execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
}
//# sourceMappingURL=EigenScope.node.d.ts.map