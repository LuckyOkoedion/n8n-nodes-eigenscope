import type {
  IDataObject,
  IExecuteFunctions,
  IHttpRequestOptions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  JsonObject,
} from "n8n-workflow";
import { NodeApiError, NodeConnectionTypes, NodeOperationError, sleep } from "n8n-workflow";

import {
  CONTRACT_VERSION,
  DECOMPOSE_MAX_TEXT_BYTES,
  DEFAULT_BASE_URL,
  EigenScopeHttpRequest,
  EigenScopeHttpRequestImpl,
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
export type {
  EigenScopeHttpRequest,
  EigenScopeHttpRequestImpl,
  EigenScopeHttpResponse,
  EigenScopeOperation,
  ExecuteEigenScopeOperationInput,
} from "./eigenScopeClient";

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
      "Protect sensitive customer details before AI calls, block hidden prompt injections in RAG documents, and restore exact values back into AI replies while keeping full control of your AI model.",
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
        description: "Choose whether to screen knowledge-base documents, protect/restore prompts, or manually clear a temporary vault",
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
            description: "Screen a knowledge-base document for hidden prompt injections before storing it",
            action: "Ingest RAG document",
          },
          {
            name: "RAG Retrieve",
            value: "ragRetrieve",
            description: "Search your screened documents and keep only safe passages for your AI prompt",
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
            description: "Replace sensitive names, numbers, and secrets with safe placeholders before calling your LLM",
            action: "Decompose prompt or tool output",
          },
          {
            name: "Rehydrate",
            value: "rehydrate",
            description: "Put the exact original names and numbers back into your LLM response",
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
            description: "Manually erase a temporary vault ticket right away when a branch finishes",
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
        description: "Unique identifier for this document (1 to 256 characters, such as 'kb-billing-01')",
      },
      {
        displayName: "Text",
        name: "text",
        type: "string",
        typeOptions: { rows: 4 },
        default: "",
        required: true,
        displayOptions: { show: { operation: ["ragIngest", "decompose"] } },
        description: "Text to protect or screen—such as a customer email, contract note, tool output, or help-center article",
      },
      {
        displayName: "Query",
        name: "query",
        type: "string",
        default: "",
        required: true,
        displayOptions: { show: { operation: ["ragRetrieve"] } },
        description: "The user question or search query used to find safe matching documents",
      },
      {
        displayName: "Vault Ticket",
        name: "vaultTicket",
        type: "string",
        default: "",
        required: true,
        displayOptions: { show: { operation: ["rehydrate", "vaultScrub"] } },
        description: "Short-lived vault ticket returned by the earlier Decompose step (starts with 'vlt_')",
      },
      {
        displayName: "LLM Task Output",
        name: "llmTaskOutput",
        type: "string",
        typeOptions: { rows: 4 },
        default: "",
        required: true,
        displayOptions: { show: { operation: ["rehydrate"] } },
        description: "The draft response returned by your OpenAI, Anthropic, Gemini, or other AI node",
      },
      {
        displayName: "Input Kind",
        name: "kind",
        type: "options",
        default: "raw_text",
        required: true,
        displayOptions: { show: { operation: ["decompose"] } },
        options: [
          {
            name: "Raw Text",
            value: "raw_text",
            description: "Ordinary text such as support tickets, emails, notes, or contracts",
          },
          {
            name: "Structured JSON",
            value: "structured_json",
            description: "JSON payloads, CRM records, or webhook bodies",
          },
          {
            name: "Chat Messages",
            value: "chat_messages",
            description: "Serialized conversation turns or chat history",
          },
        ],
        description: "Choose the format of the input text so EigenScope handles fields cleanly",
      },
      {
        displayName: "Options",
        name: "options",
        type: "collection",
        placeholder: "Add Option",
        default: {},
        displayOptions: { show: { operation: ["ragIngest"] } },
        options: [
          {
            displayName: "Intent Threshold",
            name: "intentThreshold",
            type: "number",
            typeOptions: { minValue: 0.05, maxValue: 0.95, numberPrecision: 2 },
            default: 0.35,
            description:
              "How strictly to block hidden command/hijack instructions in the document (0.05 to 0.95, default 0.35). Lower catches more subtle phrasing; raise if trusted reference text is blocked.",
          },
          {
            displayName: "SIR Threshold",
            name: "sirThreshold",
            type: "number",
            typeOptions: { minValue: 0.15, maxValue: 0.65, numberPrecision: 2 },
            default: 0.35,
            description:
              "Sensitivity for catching untrusted instruction overrides inside a document (0.15 to 0.65, default 0.35)",
          },
          {
            displayName: "Title",
            name: "title",
            type: "string",
            default: "",
            description: "Optional human-friendly title shown in search and screening results (for example, 'Billing Policy')",
          },
        ],
      },
      {
        displayName: "Options",
        name: "options",
        type: "collection",
        placeholder: "Add Option",
        default: {},
        displayOptions: { show: { operation: ["ragRetrieve"] } },
        options: [
          {
            displayName: "Candidate Pool Size",
            name: "candidatePoolN",
            type: "number",
            typeOptions: { minValue: 1, maxValue: 512 },
            default: 50,
            description:
              "How many matching chunks to check before picking final answers (1 to 512, default 50). Increase this when searching large document sets so enough clean results survive filtering.",
          },
          {
            displayName: "Intent Threshold",
            name: "intentThreshold",
            type: "number",
            typeOptions: { minValue: 0.05, maxValue: 0.95, numberPrecision: 2 },
            default: 0.35,
            description:
              "How strictly to block hidden command/hijack instructions in retrieved chunks (0.05 to 0.95, default 0.35)",
          },
          {
            displayName: "SIR Threshold",
            name: "sirThreshold",
            type: "number",
            typeOptions: { minValue: 0.15, maxValue: 0.65, numberPrecision: 2 },
            default: 0.35,
            description:
              "Sensitivity for filtering suspicious or off-topic retrieved chunks at query time (0.15 to 0.65, default 0.35)",
          },
          {
            displayName: "Top K",
            name: "topK",
            type: "number",
            typeOptions: { minValue: 1, maxValue: 100 },
            default: 10,
            description:
              "Maximum number of clean, approved passages to return to your AI node (1 to 100, default 10). Keep small (3 to 5) for focused chat answers.",
          },
        ],
      },
      {
        displayName: "Options",
        name: "options",
        type: "collection",
        placeholder: "Add Option",
        default: {},
        displayOptions: { show: { operation: ["decompose"] } },
        options: [
          {
            displayName: "Return Token Saliency",
            name: "returnTokenSaliency",
            type: "boolean",
            default: false,
            description:
              "Whether to include extra sensitivity details per token for debugging (Raw Text mode only; leave off in normal workflows to keep node output light)",
          },
          {
            displayName: "Separation Policy (JSON)",
            name: "separationPolicy",
            type: "string",
            default: "",
            description:
              "Optional JSON policy object if your security team wants custom threshold overrides. Leave blank to use recommended defaults.",
          },
          {
            displayName: "Token Limit",
            name: "tokenLimit",
            type: "number",
            typeOptions: { minValue: 1, maxValue: 4096 },
            default: 4096,
            description: "Maximum number of tokens processed from the input text (1 to 4096, default 4096)",
          },
        ],
      },
      {
        displayName: "Options",
        name: "options",
        type: "collection",
        placeholder: "Add Option",
        default: {},
        displayOptions: { show: { operation: ["rehydrate"] } },
        options: [
          {
            displayName: "Consume and Scrub Vault Ticket",
            name: "consumeAndScrubVaultTicket",
            type: "boolean",
            default: true,
            description:
              "Whether to automatically wipe the temporary vault ticket as soon as original values are restored (recommended). Turn off only if downstream branches need the same ticket, then clear it with Vault Scrub.",
          },
          {
            displayName: "Target Style Register",
            name: "targetStyleRegister",
            type: "options",
            options: [
              { name: "Neutral Institutional Brief", value: "neutral_institutional_brief" },
              { name: "Concise Technical Bullet", value: "concise_technical_bullet" },
              { name: "Preserve LLM Default", value: "preserve_llm_default" },
              { name: "Executive Summary", value: "executive_summary" },
            ],
            default: "neutral_institutional_brief",
            description:
              "Optional tone preference for restored text. Choose Preserve LLM Default to keep your model's exact formatting intact.",
          },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const credentials = await this.getCredentials("eigenScopeApi");
    const endpointUrl = String(credentials.endpointUrl ?? DEFAULT_BASE_URL);
    const httpRequestImpl: EigenScopeHttpRequestImpl = async (req: EigenScopeHttpRequest) => {
      const requestOptions: IHttpRequestOptions = {
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: req.body,
        json: false,
        returnFullResponse: true,
        ignoreHttpStatusErrors: true,
        timeout: req.timeoutMs,
      };
      const response = (await this.helpers.httpRequestWithAuthentication.call(
        this,
        "eigenScopeApi",
        requestOptions
      )) as {
        statusCode?: number;
        headers?: Record<string, string | string[] | undefined>;
        body?: unknown;
      };
      return {
        statusCode: typeof response.statusCode === "number" ? response.statusCode : 500,
        headers: response.headers,
        body: response.body ?? "",
      };
    };
    const out: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      const operation = String(this.getNodeParameter("operation", i)) as EigenScopeOperation;
      const options = this.getNodeParameter("options", i, {}) as IDataObject;
      const params: Record<string, unknown> = {};

      if (operation === "ragIngest") {
        params.docId = this.getNodeParameter("docId", i);
        params.title = options.title ?? "";
        params.text = this.getNodeParameter("text", i);
        params.sirThreshold = options.sirThreshold ?? RAG_DEFAULT_SIR_THRESHOLD;
        params.intentThreshold = options.intentThreshold ?? RAG_DEFAULT_INTENT_THRESHOLD;
      } else if (operation === "ragRetrieve") {
        params.query = this.getNodeParameter("query", i);
        params.topK = options.topK ?? 10;
        params.candidatePoolN = options.candidatePoolN ?? 50;
        params.sirThreshold = options.sirThreshold ?? RAG_DEFAULT_SIR_THRESHOLD;
        params.intentThreshold = options.intentThreshold ?? RAG_DEFAULT_INTENT_THRESHOLD;
      } else if (operation === "decompose") {
        params.text = this.getNodeParameter("text", i);
        params.kind = this.getNodeParameter("kind", i, "raw_text");
        params.tokenLimit = options.tokenLimit ?? 4096;
        params.returnTokenSaliency = options.returnTokenSaliency ?? false;
        const rawPolicy = options.separationPolicy ?? "";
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
        params.targetStyleRegister = options.targetStyleRegister ?? "neutral_institutional_brief";
        params.consumeAndScrubVaultTicket = options.consumeAndScrubVaultTicket ?? true;
      } else if (operation === "vaultScrub") {
        params.vaultTicket = this.getNodeParameter("vaultTicket", i);
      }

      try {
        const result = await executeEigenScopeOperation({
          operation,
          endpointUrl,
          attachAuthHeader: false,
          params,
          httpRequestImpl,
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
