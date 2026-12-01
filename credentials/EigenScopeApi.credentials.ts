import type {
  IAuthenticateGeneric,
  Icon,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from "n8n-workflow";

export class EigenScopeApi implements ICredentialType {
  name = "eigenScopeApi";
  displayName = "EigenScope OrthoCore API";
  icon: Icon = {
    light: "file:../nodes/EigenScope/eigenscope.svg",
    dark: "file:../nodes/EigenScope/eigenscope.dark.svg",
  };
  documentationUrl = "https://eigenscope.guardianai.network/integrations";

  properties: INodeProperties[] = [
    {
      displayName: "Endpoint URL",
      name: "endpointUrl",
      type: "string",
      default: "https://eigenscope.guardianai.network",
      required: true,
      placeholder: "https://eigenscope.guardianai.network",
      description:
        "HTTPS EigenScope cloud origin or loopback HTTP sidecar URL (localhost / 127.x.x.x / ::1).",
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

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: {
        Authorization: "=Bearer {{$credentials.bearerToken}}",
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: "={{$credentials?.endpointUrl}}",
      url: "/v1/health",
      method: "GET",
    },
  };
}
