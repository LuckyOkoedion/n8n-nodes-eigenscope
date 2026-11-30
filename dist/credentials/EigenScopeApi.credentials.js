"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EigenScopeApi = void 0;
class EigenScopeApi {
    name = "eigenScopeApi";
    displayName = "EigenScope OrthoCore API";
    documentationUrl = "https://eigenscope.guardianai.network/integrations";
    properties = [
        {
            displayName: "Endpoint URL",
            name: "endpointUrl",
            type: "string",
            default: "https://eigenscope.guardianai.network",
            required: true,
            placeholder: "https://eigenscope.guardianai.network",
            description: "HTTPS EigenScope cloud origin or loopback HTTP sidecar URL (localhost / 127.x.x.x / ::1).",
        },
        {
            displayName: "Bearer Token (ORTHOCORE_API_KEY)",
            name: "bearerToken",
            type: "string",
            typeOptions: {
                password: true,
            },
            default: "",
            required: true,
            description: "Tenant bearer credential for /v1/rag/*, /v1/decompose, /v1/rehydrate, and /v1/vault/scrub.",
        },
    ];
    authenticate = {
        type: "generic",
        properties: {
            headers: {
                Authorization: "=Bearer {{$credentials.bearerToken}}",
            },
        },
    };
    test = {
        request: {
            baseURL: "={{$credentials.endpointUrl.replace(/\\/+$/, '')}}",
            url: "/v1/health",
            method: "GET",
        },
    };
}
exports.EigenScopeApi = EigenScopeApi;
//# sourceMappingURL=EigenScopeApi.credentials.js.map