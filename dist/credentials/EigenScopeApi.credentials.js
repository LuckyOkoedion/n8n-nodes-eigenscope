"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EigenScopeApi = void 0;
class EigenScopeApi {
    constructor() {
        this.name = "eigenScopeApi";
        this.displayName = "EigenScope OrthoCore API";
        this.icon = {
            light: "file:../nodes/EigenScope/eigenscope.svg",
            dark: "file:../nodes/EigenScope/eigenscope.dark.svg",
        };
        this.documentationUrl = "https://eigenscope.guardianai.network/integrations";
        this.properties = [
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
        this.authenticate = {
            type: "generic",
            properties: {
                headers: {
                    Authorization: "=Bearer {{$credentials.bearerToken}}",
                },
            },
        };
        this.test = {
            request: {
                baseURL: "={{$credentials?.endpointUrl}}",
                url: "/v1/health",
                method: "GET",
            },
        };
    }
}
exports.EigenScopeApi = EigenScopeApi;
//# sourceMappingURL=EigenScopeApi.credentials.js.map