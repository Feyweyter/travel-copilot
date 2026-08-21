import { ChatOllama } from '@langchain/ollama';
import { z } from 'zod';

const tripIntentSchema = z.object({
  isTripRequest: z
    .boolean()
    .describe('True when the user wants to travel or drive to a destination'),
  destination: z
    .string()
    .optional()
    .describe('Destination place name in standard geographic form (Latin script)'),
});

export class TripIntentDetector {
  constructor(
    private readonly ollamaUrl: string,
    private readonly model: string
  ) {}

  async detect(message: string): Promise<{ isTripRequest: boolean; destination?: string }> {
    const llm = new ChatOllama({
      baseUrl: this.ollamaUrl,
      model: this.model,
      temperature: 0,
    }).withStructuredOutput(tripIntentSchema);

    return llm.invoke(
      `Analyze this travel-related message. Detect if the user wants to travel/drive to a destination.
If yes, extract the destination as a standard place name (transliterate to Latin script if needed).
Message: "${message}"`
    );
  }
}
