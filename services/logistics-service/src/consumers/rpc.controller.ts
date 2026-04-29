import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import { AgencyService } from '../services/agency.service';
import { RelayPointService } from '../services/relay-point.service';
import { TransporterService } from '../services/transporter.service';
import { DeliveryPricingService } from '../services/delivery-pricing.service';

@Controller()
export class LogisticsRpcController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly relayPointService: RelayPointService,
    private readonly transporterService: TransporterService,
    private readonly deliveryPricingService: DeliveryPricingService,
  ) {}

  @MessagePattern(KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_OWNER)
  async getAgencyByOwnerId(@Payload() payload: { ownerId: string }) {
    const agency = await this.agencyService.findOptionalByOwnerId(payload.ownerId);
    return agency ? { id: agency.id, ownerId: agency.ownerId } : { id: null, ownerId: payload.ownerId };
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_RELAY_POINT)
  async getAgencyByRelayPointId(@Payload() payload: { relayPointId: string }) {
    const agencyId = await this.agencyService.findAgencyIdByRelayPointId(payload.relayPointId);
    return { agencyId, relayPointId: payload.relayPointId };
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_TRANSPORTER)
  async getAgencyByTransporterId(@Payload() payload: { transporterId: string }) {
    const agencyId = await this.agencyService.findAgencyIdByTransporterId(payload.transporterId);
    return { agencyId, transporterId: payload.transporterId };
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_RELAY_POINTS_BY_REPRESENTANT)
  async getRelayPointsByRepresentant(@Payload() payload: { representantId: string }) {
    return this.relayPointService.getRelayPointsByRepresentant(payload.representantId);
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_TRANSPORTERS_BY_REPRESENTANT)
  async getTransportersByRepresentant(@Payload() payload: { representantId: string }) {
    return this.transporterService.getTransportersByRepresentant(payload.representantId);
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['logistics-service'].GET_CALCULATED_ROUTES)
  async getCalculatedRoutes(@Payload() payload: { calculatedRoutesId: string }) {
    return this.deliveryPricingService.getCalculatedRoutes(payload.calculatedRoutesId);
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['logistics-service'].CALCULATE_LOGISTICS_COST)
  async calculateLogisticsCost(
    @Payload()
    payload: {
      calculatedRoutesId: string;
      selectedRoutes: Array<{ sellerId: string; depositCity: string; routeId: string }>;
    },
  ) {
    const totalLogisticsCost = await this.deliveryPricingService.calculateLogisticsCost(
      payload.calculatedRoutesId,
      payload.selectedRoutes,
    );
    return { totalLogisticsCost };
  }
}
