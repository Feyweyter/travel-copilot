import { ChatOllama } from '@langchain/ollama';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

export class TripPromptService {
  constructor(
    private readonly ollamaUrl: string,
    private readonly model: string
  ) {}

  async askForFuel(originalMessage: string, tankCapacityLiters: number): Promise<string> {
    const llm = new ChatOllama({
      baseUrl: this.ollamaUrl,
      model: this.model,
      temperature: 0.2,
    });

    const response = await llm.invoke([
      new SystemMessage(
        'You ask the user for their current fuel level in liters. ' +
          'Reply in the SAME language as the user message. ' +
          'Ask for a number only (liters). Mention the tank capacity as the maximum. ' +
          'Be brief — one or two sentences.'
      ),
      new HumanMessage(
        `User message: "${originalMessage}"\nTank capacity: ${tankCapacityLiters} liters`
      ),
    ]);

    return typeof response.content === 'string'
      ? response.content
      : 'How many liters of fuel do you have now? Reply with a number.';
  }

  async noCarConfigured(originalMessage: string): Promise<string> {
    return this.shortReply(
      originalMessage,
      'Tell the user they need to configure their car first using the /car command.'
    );
  }

  async noTankCapacity(originalMessage: string): Promise<string> {
    return this.shortReply(
      originalMessage,
      'Tell the user to set tank capacity via /car (include capacity as the 4th value).'
    );
  }

  async invalidFuelLevel(
    originalMessage: string,
    tankCapacityLiters: number,
    value: number
  ): Promise<string> {
    return this.shortReply(
      originalMessage,
      `Tell the user the fuel level must be a number between 0 and ${tankCapacityLiters} liters. They sent ${value}. Ask them to try again with a number only.`
    );
  }

  buildTripQuestion(
    originalMessage: string,
    destination: string,
    fuelLiters: number
  ): string {
    return (
      `${originalMessage}\n\n` +
      `[Context: destination is "${destination}", current fuel is ${fuelLiters} liters. ` +
      `Use calculate_route to get distance and travel time, get_car for car details, ` +
      `and calculate_fuel to check if fuel is sufficient. ` +
      `Respond in the same language as the user message above.]`
    );
  }

  private async shortReply(originalMessage: string, instruction: string): Promise<string> {
    const llm = new ChatOllama({
      baseUrl: this.ollamaUrl,
      model: this.model,
      temperature: 0.2,
    });

    const response = await llm.invoke([
      new SystemMessage(
        'Reply briefly in the SAME language as the user message. One or two sentences.'
      ),
      new HumanMessage(`User message: "${originalMessage}"\nInstruction: ${instruction}`),
    ]);

    return typeof response.content === 'string'
      ? response.content
      : 'Please try again.';
  }
}
