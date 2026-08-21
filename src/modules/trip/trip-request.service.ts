import type { UserVehicleRepository } from '../../ports/user-vehicle-repository.js';
import { needsFuelUpdate } from '../../fuel/staleness.js';
import { TripIntentDetector } from './trip-intent-detector.js';
import { TripPromptService } from './trip-prompt.service.js';

export interface PendingTrip {
  destination: string;
  originalMessage: string;
}

export type TripHandlingResult =
  | { type: 'not_trip' }
  | { type: 'no_car'; originalMessage: string }
  | { type: 'no_tank_capacity'; originalMessage: string }
  | { type: 'ask_fuel'; prompt: string; pending: PendingTrip }
  | { type: 'proceed'; question: string; destination: string };

export class TripRequestService {
  constructor(
    private readonly intentDetector: TripIntentDetector,
    private readonly promptService: TripPromptService,
    private readonly userVehicleRepository: UserVehicleRepository,
    private readonly fuelLevelMaxAgeMinutes: number
  ) {}

  async handle(message: string, userId: number): Promise<TripHandlingResult> {
    const intent = await this.intentDetector.detect(message);
    if (!intent.isTripRequest || !intent.destination) {
      return { type: 'not_trip' };
    }

    const vehicle = await this.userVehicleRepository.getByUserId(userId);
    if (!vehicle) {
      return { type: 'no_car', originalMessage: message };
    }

    if (!vehicle.tankCapacityLiters) {
      return { type: 'no_tank_capacity', originalMessage: message };
    }

    if (needsFuelUpdate(vehicle, this.fuelLevelMaxAgeMinutes)) {
      const prompt = await this.promptService.askForFuel(
        message,
        vehicle.tankCapacityLiters
      );
      return {
        type: 'ask_fuel',
        prompt,
        pending: { destination: intent.destination, originalMessage: message },
      };
    }

    return {
      type: 'proceed',
      destination: intent.destination,
      question: this.promptService.buildTripQuestion(
        message,
        intent.destination,
        vehicle.currentFuelLiters!
      ),
    };
  }

  buildQuestionAfterFuelUpdate(
    pending: PendingTrip,
    fuelLiters: number
  ): string {
    return this.promptService.buildTripQuestion(
      pending.originalMessage,
      pending.destination,
      fuelLiters
    );
  }
}
