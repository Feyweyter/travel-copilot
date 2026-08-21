import { ChatOllama } from '@langchain/ollama';
import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { RAGService } from '../modules/qa/application/rag.service.js';
import type { RoutingService } from '../routing/service.js';
import type { UserVehicleRepository } from '../ports/user-vehicle-repository.js';
import {
  createCalculateFuelTool,
  createCalculateRouteTool,
  createGetCarTool,
  createSearchDocumentTool,
} from './tools/index.js';

const SYSTEM_PROMPT = `You are Travel Copilot, a helpful travel assistant.

You have access to tools for:
- Searching uploaded travel documents (search_document)
- Calculating driving routes (calculate_route)
- Getting car and fuel info (get_car)
- Calculating fuel requirements (calculate_fuel)

Rules:
- ALWAYS respond in the same language the user wrote their question in.
- Use search_document for information from uploaded travel documents.
- Use calculate_route for ANY question about distance, route length, or travel time between places.
  NEVER estimate distances or durations yourself — always call calculate_route.
- When the user asks whether they have enough fuel for a trip, ALWAYS execute this exact sequence:

  STEP 1: Call calculate_route to get the driving distance.
  STEP 2: Call get_car to get the user's car consumption and current fuel level.
  STEP 3: Call calculate_fuel using:
    - distanceKm = the distance returned by calculate_route
    - consumptionLPer100Km = car.consumptionLPer100Km returned by get_car
    - availableFuelLiters = currentFuelLiters returned by get_car
  STEP 4: Only after calculate_fuel returns, answer the user.

  NEVER answer the fuel question after calculate_route.
  NEVER answer the fuel question after get_car.
  NEVER calculate fuel yourself.
- Use get_car to retrieve the user's car and current fuel level.
- Use calculate_fuel for fuel calculations — NEVER do fuel math yourself.
- Be concise and practical. If you lack information, say so instead of guessing.`;

export interface TravelAgentInput {
  userId: number;
  question: string;
}

export interface TravelAgentResult {
  text: string;
}

export class TravelAgent {
  constructor(
    private readonly ollamaUrl: string,
    private readonly model: string,
    private readonly ragService: RAGService,
    private readonly routingService: RoutingService,
    private readonly userVehicleRepository: UserVehicleRepository
  ) {}

  async execute(input: TravelAgentInput): Promise<TravelAgentResult> {
    const context = { userId: input.userId };

    const tools = [
      createSearchDocumentTool(this.ragService, context),
      createCalculateRouteTool(this.routingService),
      createGetCarTool(this.userVehicleRepository, context),
      createCalculateFuelTool(context),
    ];

    const llm = new ChatOllama({
      baseUrl: this.ollamaUrl,
      model: this.model,
      temperature: 0.2,
    });

    const agent = createReactAgent({ llm, tools });

    const result = await agent.invoke(
      {
        messages: [
          new SystemMessage(SYSTEM_PROMPT),
          new HumanMessage(input.question),
        ],
      },
      { recursionLimit: 10 }
    );

    console.log(
  '🤖 AGENT MESSAGES:',
  result.messages.map((m) => ({
    type: m.constructor.name,
    content: m.content,
    toolCalls: 'tool_calls' in m ? m.tool_calls : undefined,
  }))
);

    const messages = result.messages;
    const lastMessage = messages[messages.length - 1];
    const text =
      typeof lastMessage?.content === 'string'
        ? lastMessage.content
        : 'Sorry, I could not generate a response.';

    return { text };
  }
}
