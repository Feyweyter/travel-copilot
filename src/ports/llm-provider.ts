export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMInput {
  messages: LLMMessage[];
  temperature?: number;
}

export interface LLMResponse {
  text: string;
}

/**
 * Abstraction over the chat/completion model (Ollama today). The LLM only
 * ever produces language - deterministic calculations (distance, fuel,
 * etc.) stay in application services, never in a prompt.
 */
export interface LLMProvider {
  generate(input: LLMInput): Promise<LLMResponse>;
}
