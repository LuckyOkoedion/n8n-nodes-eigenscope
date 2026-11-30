export interface EigenScopeCredentialProperty {
  displayName: string;
  name: string;
  type: "string" | "hidden" | "boolean";
  typeOptions?: {
    password?: boolean;
  };
  default: string | boolean;
  required?: boolean;
  placeholder?: string;
  description?: string;
}

export interface EigenScopeICredentialType {
  name: string;
  displayName: string;
  documentationUrl: string;
  properties: EigenScopeCredentialProperty[];
  authenticate: {
    type: "generic";
    properties: {
      headers: {
        Authorization: string;
      };
    };
  };
  test: {
    request: {
      baseURL: string;
      url: string;
      method: "GET";
    };
  };
}

export class EigenScopeApi implements EigenScopeICredentialType {
  name = "eigenScopeApi";
  displayName = "EigenScope OrthoCore API";
  documentationUrl = "https://eigenscope.guardianai.network/integrations";

  properties: EigenScopeCredentialProperty[] = [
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

  authenticate = {
    type: "generic" as const,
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
      method: "GET" as const,
    },
  };
}
