export type ModelProviderId = "local" | "patrocinada" | "propia";

export interface ModelMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ModelCompletionRequest {
  system: string;
  messages: ModelMessage[];
  maxTokens: number;
  json?: boolean;
}

export interface ModelCompletionResponse {
  text: string;
}

export interface ModelAvailability {
  ok: boolean;
  reason?: string;
}

export interface ModelProvider {
  id: ModelProviderId;
  available(): Promise<ModelAvailability>;
  complete(req: ModelCompletionRequest): Promise<ModelCompletionResponse>;
}

export interface LocalModelProgress {
  progress: number; // 0 a 1
  text: string;
}

export type ModelErrorCode =
  | "WEBGPU_UNAVAILABLE"
  | "DAILY_LIMIT_REACHED"
  | "SPONSORED_UNAVAILABLE"
  | "CUSTOM_NOT_CONFIGURED"
  | "IMAGE_DATA_REJECTED"
  | "REQUEST_FAILED";

export class ModelProviderError extends Error {
  readonly code: ModelErrorCode;

  constructor(code: ModelErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ModelProviderError";
    this.code = code;
  }
}

