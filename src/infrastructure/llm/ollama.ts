import { Ollama } from 'ollama';
import type { LLMInput, LLMProvider, LLMResponse } from '../../ports/llm-provider.js';

export class OllamaLLMProvider implements LLMProvider {
  private readonly client: Ollama;

  constructor(
    host: string,
    private readonly model: string
  ) {
    this.client = new Ollama({ host });
  }

  async generate(input: LLMInput): Promise<LLMResponse> {
    const response = await this.client.chat({
      model: this.model,
      messages: input.messages,
      options: {
        temperature: input.temperature ?? 0.2,
      },
    });

    return { text: response.message.content };
  }
}
