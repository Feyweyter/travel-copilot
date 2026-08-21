import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import type { RAGService } from '../../modules/qa/application/rag.service.js';
import type { RoutingService } from '../../routing/service.js';
import type { UserVehicleRepository } from '../../ports/user-vehicle-repository.js';
import { calculateFuel } from '../../fuel/calculator.js';

export interface ToolContext {
  userId: number;
}

export function createSearchDocumentTool(ragService: RAGService, context: ToolContext) {
  return tool(
    async ({ query }) => {
      const chunks = await ragService.retrieve(query, {
        userId: context.userId.toString(),
        topK: 5,
      });

      if (chunks.length === 0) {
        return 'No relevant document content found.';
      }

      return chunks
        .map((chunk, i) => {
          const location = chunk.page
            ? `${chunk.filename}, page ${chunk.page}`
            : chunk.filename;
          return `[${i + 1}] (${location})\n${chunk.text}`;
        })
        .join('\n\n');
    },
    {
      name: 'search_document',
      description:
        'Search uploaded travel documents for relevant information. Use this to find destinations, itineraries, hotel names, or any facts from user documents.',
      schema: z.object({
        query: z.string().describe('The search query'),
      }),
    }
  );
}

export function createCalculateRouteTool(routingService: RoutingService) {
  return tool(
    async ({ origin, destination }) => {
       console.log('🔥 createCalculateRouteTool CALLED');
      const result = await routingService.calculateRoute(
        { query: origin },
        { query: destination }
      );
      return JSON.stringify(result);
    },
    {
      name: 'calculate_route',
      description:
        'Calculate driving distance (km) and travel time between two places using OSRM. ' +
  'Use whenever the user asks about distance, route, travel time, or whether they have enough fuel for a trip. ' +
  'If the user asks about fuel, this tool only provides the route distance. ' +
  'After receiving the route result, you MUST call get_car to retrieve the user vehicle and current fuel level. ' +
  'Then you MUST call calculate_fuel using the route distance, car consumption, and current fuel. ' +
  'Do not answer the fuel question after this tool alone.',
      schema: z.object({
        origin: z
          .string()
          .describe('Starting place name in standard geographic form, e.g. "Sarajevo"'),
        destination: z
          .string()
          .describe('Destination place name in standard geographic form, e.g. "Mostar"'),
      }),
    }
  );
}

export function createGetCarTool(
  userVehicleRepository: UserVehicleRepository,
  context: ToolContext
) {
  return tool(
    async () => {
      console.log('🔥 GET_CAR CALLED');
      const vehicle = await userVehicleRepository.getByUserId(context.userId);
      if (!vehicle) {
        return 'No car configured. User should run /car first.';
      }

      console.log('GET_CAR RESULT:', {
  consumption: vehicle.consumptionLPer100Km,
  currentFuel: vehicle.currentFuelLiters,
});

      return JSON.stringify({
        car: {
          name: vehicle.carName,
          fuelType: vehicle.fuelType,
          consumptionLPer100Km: vehicle.consumptionLPer100Km,
          tankCapacityLiters: vehicle.tankCapacityLiters ?? null,
        },
        currentFuelLiters: vehicle.currentFuelLiters ?? null,
        fuelUpdatedAt: vehicle.fuelUpdatedAt?.toISOString() ?? null,
      });
    },
    {
      name: 'get_car',
      description:
        `
Get the user's configured car and current fuel information.

Returns:
- car.name: user's car name/model.
- car.fuelType: type of fuel.
- car.consumptionLPer100Km: vehicle fuel consumption in liters per 100 km. Use this exact value for fuel calculations.
- car.tankCapacityLiters: maximum tank capacity in liters, or null if unknown.
- currentFuelLiters: amount of fuel currently available in the tank, or null if unknown.
- fuelUpdatedAt: timestamp when the current fuel level was last updated.

IMPORTANT:
- Never invent or estimate car data.
- If currentFuelLiters is available, use it as availableFuelLiters when calling calculate_fuel.
- Use car.consumptionLPer100Km as consumptionLPer100Km when calling calculate_fuel.
- If the user asks whether they have enough fuel for a trip, you MUST call calculate_fuel after calling get_car.
- Pass the actual trip distance as distanceKm.
- Do not answer whether there is enough fuel based on get_car alone.
- Do not perform fuel calculations yourself. Let calculate_fuel determine fuelRequiredLiters, remainingFuelLiters, and enoughFuel.
`,
      schema: z.object({}),
    }
  );
}

export function createCalculateFuelTool(context: ToolContext) {
  return tool(
    async ({ distanceKm, consumptionLPer100Km, availableFuelLiters }) => {
      console.log('CALCULATE_FUEL INPUT:', {
        distanceKm,
        consumptionLPer100Km,
        availableFuelLiters,
      });
      const result = calculateFuel({
        distanceKm,
        consumptionLPer100Km,
        availableFuelLiters,
      });
      return JSON.stringify(result);
    },
    {
      name: 'calculate_fuel',
      description:
        `
Calculate fuel requirements for a trip.

This tool is the ONLY source of truth for fuel calculations.

ALWAYS use this tool when the user asks:
- whether they have enough fuel;
- how much fuel a trip requires;
- how much fuel will remain after a trip;
- whether they need to refuel.

Inputs:
- distanceKm: total driving distance for the trip.
- consumptionLPer100Km: vehicle fuel consumption in liters per 100 kilometers.
- availableFuelLiters: fuel currently available before the trip, in liters.

Returns:
- fuelRequiredLiters: total amount of fuel required for the trip.
- availableFuelLiters: amount of fuel available before the trip.
- remainingFuelLiters: availableFuelLiters minus fuelRequiredLiters.
  - Positive = fuel remains after the trip.
  - Zero = exactly enough fuel.
  - Negative = there is not enough fuel. The absolute value of remainingFuelLiters
    represents the additional amount of fuel needed.
- enoughFuel: true when there is enough fuel, false when there is not enough fuel.

IMPORTANT:
- Never calculate these values yourself.
- Never estimate or modify the returned values.
- Never contradict enoughFuel.
- If enoughFuel is true, tell the user there is enough fuel.
- If enoughFuel is false, tell the user there is NOT enough fuel.
- If enoughFuel is false, state how much additional fuel is needed using
  abs(remainingFuelLiters).
`,
      schema: z.object({
        distanceKm: z.number().describe('Driving distance in kilometers'),
        consumptionLPer100Km: z.number().describe('Fuel consumption in liters per 100 km'),
        availableFuelLiters: z.number().describe('Currently available fuel in liters'),
      }),
    }
  );
}
