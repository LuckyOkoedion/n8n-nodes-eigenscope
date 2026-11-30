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
export declare class EigenScopeApi implements EigenScopeICredentialType {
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
//# sourceMappingURL=EigenScopeApi.credentials.d.ts.map