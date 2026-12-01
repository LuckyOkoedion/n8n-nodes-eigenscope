import type { IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription, JsonObject } from "n8n-workflow";
import { NodeApiError, NodeConnectionTypes, NodeOperationError, sleep } from "n8n-workflow";

import {
  CONTRACT_VERSION,
  DECOMPOSE_MAX_TEXT_BYTES,
  DEFAULT_BASE_URL,
  EigenScopeNodeError,
  EigenScopeOperation,
  N8N_EIGENSCOPE_VERSION,
  RAG_DEFAULT_INTENT_THRESHOLD,
  RAG_DEFAULT_SIR_THRESHOLD,
  RAG_INTENT_THRESHOLD_MAX,
  RAG_INTENT_THRESHOLD_MIN,
  RAG_MAX_CANDIDATES,
  RAG_MAX_TEXT_BYTES,
  RAG_MAX_TOP_K,
  RAG_SIR_THRESHOLD_MAX,
  RAG_SIR_THRESHOLD_MIN,
  ZERO_REQUEST_ID,
  executeEigenScopeOperation,
  isRecord,
  newIdempotencyKey,
  newRequestId,
  validateServiceOrigin,
} from "./eigenScopeClient";

export {
  CONTRACT_VERSION,
  DECOMPOSE_MAX_TEXT_BYTES,
  DEFAULT_BASE_URL,
  EigenScopeNodeError,
  N8N_EIGENSCOPE_VERSION,
  RAG_DEFAULT_INTENT_THRESHOLD,
  RAG_DEFAULT_SIR_THRESHOLD,
  RAG_INTENT_THRESHOLD_MAX,
  RAG_INTENT_THRESHOLD_MIN,
  RAG_MAX_CANDIDATES,
  RAG_MAX_TEXT_BYTES,
  RAG_MAX_TOP_K,
  RAG_SIR_THRESHOLD_MAX,
  RAG_SIR_THRESHOLD_MIN,
  executeEigenScopeOperation,
  newIdempotencyKey,
  newRequestId,
  validateServiceOrigin,
};
export type { EigenScopeOperation, ExecuteEigenScopeOperationInput } from "./eigenScopeClient";

export class EigenScope implements INodeType {
  description: INodeTypeDescription = {
    displayName: "EigenScope",
    name: "eigenScope",
    icon: {
      light: "file:eigenscope.svg",
      dark: "file:eigenscope.dark.svg",
    },
    group: ["transform"],
    version: 1,
    usableAsTool: true,
    subtitle: '={{$parameter["operation"]}}',
    description:
      "Two-Axis RAG Defense (/v1/rag/ingest, /v1/rag/retrieve) & 4-Channel Prompt Separation (/v1/decompose, /v1/rehydrate, /v1/vault/scrub)",
    defaults: {
      name: "EigenScope",
    },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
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

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const credentials = await this.getCredentials("eigenScopeApi");
    const endpointUrl = String(credentials.endpointUrl ?? DEFAULT_BASE_URL);
    const bearerToken = String(credentials.bearerToken ?? "");
    const out: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      const operation = String(this.getNodeParameter("operation", i)) as EigenScopeOperation;
      const params: Record<string, unknown> = {};

      if (operation === "ragIngest") {
        params.docId = this.getNodeParameter("docId", i);
        params.title = this.getNodeParameter("title", i, "");
        params.text = this.getNodeParameter("text", i);
        params.sirThreshold = this.getNodeParameter("sirThreshold", i, RAG_DEFAULT_SIR_THRESHOLD);
        params.intentThreshold = this.getNodeParameter(
          "intentThreshold",
          i,
          RAG_DEFAULT_INTENT_THRESHOLD
        );
      } else if (operation === "ragRetrieve") {
        params.query = this.getNodeParameter("query", i);
        params.topK = this.getNodeParameter("topK", i, 10);
        params.candidatePoolN = this.getNodeParameter("candidatePoolN", i, 50);
        params.sirThreshold = this.getNodeParameter("sirThreshold", i, RAG_DEFAULT_SIR_THRESHOLD);
        params.intentThreshold = this.getNodeParameter(
          "intentThreshold",
          i,
          RAG_DEFAULT_INTENT_THRESHOLD
        );
      } else if (operation === "decompose") {
        params.text = this.getNodeParameter("text", i);
        params.kind = this.getNodeParameter("kind", i, "raw_text");
        params.tokenLimit = this.getNodeParameter("tokenLimit", i, 4096);
        params.returnTokenSaliency = this.getNodeParameter("returnTokenSaliency", i, false);
        const rawPolicy = this.getNodeParameter("separationPolicy", i, "");
        if (typeof rawPolicy === "string" && rawPolicy.trim()) {
          let policyParsed: unknown;
          let policyJsonInvalid = false;
          try {
            policyParsed = JSON.parse(rawPolicy);
          } catch {
            policyJsonInvalid = true;
          }
          if (policyJsonInvalid || !isRecord(policyParsed)) {
            if (this.continueOnFail()) {
              out.push({
                json: {
                  error: "separationPolicy must be a valid JSON object",
                  http_status: 400,
                  error_code: "INVALID_REQUEST_SCHEMA",
                  reason_code: "MALFORMED_JSON",
                  request_id: ZERO_REQUEST_ID,
                },
                pairedItem: { item: i },
              });
              continue;
            }
            throw new NodeOperationError(
              this.getNode(),
              "separationPolicy must be a valid JSON object",
              { itemIndex: i }
            );
          }
          params.separationPolicy = policyParsed;
        } else if (isRecord(rawPolicy)) {
          params.separationPolicy = rawPolicy;
        }
      } else if (operation === "rehydrate") {
        params.vaultTicket = this.getNodeParameter("vaultTicket", i);
        params.llmTaskOutput = this.getNodeParameter("llmTaskOutput", i);
        params.targetStyleRegister = this.getNodeParameter(
          "targetStyleRegister",
          i,
          "neutral_institutional_brief"
        );
        params.consumeAndScrubVaultTicket = this.getNodeParameter(
          "consumeAndScrubVaultTicket",
          i,
          true
        );
      } else if (operation === "vaultScrub") {
        params.vaultTicket = this.getNodeParameter("vaultTicket", i);
      }

      try {
        const result = await executeEigenScopeOperation({
          operation,
          endpointUrl,
          bearerToken,
          params,
          sleepImpl: sleep,
        });
        out.push({ json: result as JsonObject, pairedItem: { item: i } });
      } catch (err) {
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
            pairedItem: { item: i },
          });
          continue;
        }
        if (
          err instanceof EigenScopeNodeError &&
          (err.httpStatus >= 500 || err.httpStatus === 429 || err.httpStatus === 401 || err.httpStatus === 403 || err.httpStatus === 422 || err.httpStatus === 409 || err.httpStatus === 410)
        ) {
          throw new NodeApiError(this.getNode(), {
            message: err.message,
            httpCode: String(err.httpStatus),
            description: `${err.errorCode} (${err.reasonCode}) [${err.requestId}]`,
          } as JsonObject);
        }
        throw new NodeOperationError(
          this.getNode(),
          err instanceof Error ? err.message : String(err),
          { itemIndex: i }
        );
      }
    }

    return [out];
  }
}
