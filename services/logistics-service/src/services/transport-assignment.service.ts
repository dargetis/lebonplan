import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { AgencyRepository } from '../repositories/agency.repository';
import { DeliveryRepository } from '../repositories/delivery.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { StepManagementService } from './step-management.service';
import { RelayPoint, Transporter } from '../database/schema';

const DEFAULT_COUNTRY_CODE = (process.env.LOGISTICS_ROUTE_COUNTRY_CODE || 'CM').toLowerCase();

type TransportTaskAuthority =
  | { mode: 'agency'; agencyId: string; agencyName?: string | null }
  | { mode: 'claim' };

export interface TransportTaskSummary {
  deliveryId: string;
  deliveryStatus: string;
  packageId: string;
  packageCode: string;
  packageDescription?: string | null;
  packageWeightGrams: number;
  packageHeightCm: number;
  packageWidthCm: number;
  packageStatus: string;
  stepId: string;
  stepStatus: string;
  stepDescription?: string | null;
  fromRelayPointId: string;
  fromRelayPointName: string;
  fromRelayPointCity: string;
  toRelayPointId: string;
  toRelayPointName: string;
  toRelayPointCity: string;
  authority: TransportTaskAuthority;
  priceFcfa: number;
  paidBy: 'BUYER' | 'SELLER' | 'FREE';
}

@Injectable()
export class TransportAssignmentService {
  constructor(
    private readonly agencyRepository: AgencyRepository,
    private readonly deliveryRepository: DeliveryRepository,
    private readonly relayPointRepository: RelayPointRepository,
    private readonly transporterRepository: TransporterRepository,
    private readonly stepManagementService: StepManagementService,
    private readonly logger: LoggerService,
  ) {}

  async getClaimableTransportTasks(
    userId: string,
    transporterId?: string,
  ): Promise<TransportTaskSummary[]> {
    const myTransporters = await this.transporterRepository.findEligibleByRepresentantId(userId);
    const selectedTransporters = transporterId
      ? myTransporters.filter((item) => item.id === transporterId)
      : myTransporters;

    if (selectedTransporters.length === 0) {
      return [];
    }

    const independentTransporters: Transporter[] = [];
    for (const transporter of selectedTransporters) {
      const agencyId = await this.agencyRepository.findAgencyByTransporterId(transporter.id);
      if (!agencyId) {
        independentTransporters.push(transporter);
      }
    }

    if (independentTransporters.length === 0) {
      return [];
    }

    const rows = await this.deliveryRepository.findUnresolvedRelayTransportSteps('current');
    const tasks = await this.mapTransportTaskRows(rows);

    return tasks.filter((task) => {
      if (task.authority.mode !== 'claim') {
        return false;
      }

      return independentTransporters.some((transporter) =>
        this.isTransporterEligibleForTask(transporter, task),
      );
    });
  }

  async getAgencyAssignableTransportTasks(
    agencyId: string,
  ): Promise<TransportTaskSummary[]> {
    const rows = await this.deliveryRepository.findUnresolvedRelayTransportSteps('current');
    const tasks = await this.mapTransportTaskRows(rows);

    return tasks.filter((task) => (
      task.authority.mode === 'agency' && task.authority.agencyId === agencyId
    ));
  }

  async claimTransportTask(input: {
    userId: string;
    deliveryId: string;
    stepId: string;
    transporterId: string;
  }): Promise<any> {
    const transporter = await this.resolveUserTransporter(input.userId, input.transporterId);
    const task = await this.resolveTransportTask(input.deliveryId, input.stepId);

    const transporterAgencyId = await this.agencyRepository.findAgencyByTransporterId(transporter.id);
    if (transporterAgencyId) {
      throw new ForbiddenException('Un transporteur d agence ne peut pas claim librement un transport');
    }

    if (task.authority.mode === 'agency') {
      throw new ForbiddenException('Ce transport doit etre assigne par son agence');
    }

    if (!this.isTransporterEligibleForTask(transporter, task)) {
      throw new BadRequestException('Ce transporteur ne couvre pas ce trajet ou ce colis');
    }

    const result = await this.stepManagementService.resolveRelayPointTransportStep({
      deliveryId: input.deliveryId,
      stepId: input.stepId,
      transporterId: transporter.id,
      transporterName: transporter.name,
    });

    this.logger.info('Transport task claimed', {
      deliveryId: input.deliveryId,
      stepId: input.stepId,
      transporterId: transporter.id,
      userId: input.userId,
    });

    return {
      deliveryId: input.deliveryId,
      stepId: input.stepId,
      transporterId: transporter.id,
      pickupStep: result.pickupStep,
      depositStep: result.depositStep,
    };
  }

  async assignAgencyTransportTask(input: {
    agencyId: string;
    deliveryId: string;
    stepId: string;
    transporterId: string;
  }): Promise<any> {
    const task = await this.resolveTransportTask(input.deliveryId, input.stepId);
    if (task.authority.mode !== 'agency' || task.authority.agencyId !== input.agencyId) {
      throw new ForbiddenException('Ce transport ne depend pas de cette agence');
    }

    const transporter = await this.resolveAgencyTransporter(input.agencyId, input.transporterId);
    if (!this.isTransporterEligibleForTask(transporter, task)) {
      throw new BadRequestException('Ce transporteur ne couvre pas ce trajet ou ce colis');
    }

    const result = await this.stepManagementService.resolveRelayPointTransportStep({
      deliveryId: input.deliveryId,
      stepId: input.stepId,
      transporterId: transporter.id,
      transporterName: transporter.name,
    });

    this.logger.info('Agency assigned transport task', {
      agencyId: input.agencyId,
      deliveryId: input.deliveryId,
      stepId: input.stepId,
      transporterId: transporter.id,
    });

    return {
      deliveryId: input.deliveryId,
      stepId: input.stepId,
      transporterId: transporter.id,
      pickupStep: result.pickupStep,
      depositStep: result.depositStep,
    };
  }

  private async resolveUserTransporter(userId: string, transporterId: string): Promise<Transporter> {
    const myTransporters = await this.transporterRepository.findEligibleByRepresentantId(userId);
    const transporter = myTransporters.find((item) => item.id === transporterId);
    if (!transporter) {
      throw new ForbiddenException('Transporteur introuvable pour cet utilisateur');
    }
    return transporter;
  }

  private async resolveAgencyTransporter(agencyId: string, transporterId: string): Promise<Transporter> {
    const transporterIds = await this.agencyRepository.findTransportersByAgencyId(agencyId);
    if (!transporterIds.includes(transporterId)) {
      throw new BadRequestException('Le transporteur doit appartenir a votre agence');
    }

    const transporter = await this.transporterRepository.findById(transporterId);
    if (!transporter || !['approved', 'exempt'].includes(transporter.kycStatus)) {
      throw new BadRequestException('Transporteur non operationnel');
    }

    return transporter;
  }

  private async resolveTransportTask(deliveryId: string, stepId: string): Promise<TransportTaskSummary> {
    const rows = await this.deliveryRepository.findUnresolvedRelayTransportSteps('current');
    const row = rows.find((item) => item.deliveryId === deliveryId && item.stepId === stepId);
    if (!row) {
      throw new NotFoundException('Transport relay-to-relay introuvable');
    }

    const [task] = await this.mapTransportTaskRows([row]);
    if (!task) {
      throw new NotFoundException('Transport relay-to-relay introuvable');
    }

    return task;
  }

  private async mapTransportTaskRows(rows: any[]): Promise<TransportTaskSummary[]> {
    if (rows.length === 0) {
      return [];
    }

    const relayPointIds = Array.from(
      new Set(rows.flatMap((row) => [row.stepHandlerId, row.stepRecipientId]).filter(Boolean)),
    );
    const relayPoints = await this.relayPointRepository.findByIds(relayPointIds);
    const relayPointMap = new Map(relayPoints.map((item) => [item.id, item]));

    const tasks: TransportTaskSummary[] = [];
    for (const row of rows) {
      const fromRelayPoint = relayPointMap.get(row.stepHandlerId);
      const toRelayPoint = relayPointMap.get(row.stepRecipientId);
      if (!fromRelayPoint || !toRelayPoint) {
        continue;
      }

      const authority = await this.resolveAuthority(row.stepPricingRefs ?? [], fromRelayPoint, toRelayPoint);

      tasks.push({
        deliveryId: row.deliveryId,
        deliveryStatus: row.deliveryStatus,
        packageId: row.packageId,
        packageCode: row.packageCode,
        packageDescription: row.packageDescription,
        packageWeightGrams: row.packageWeightGrams,
        packageHeightCm: row.packageHeightCm,
        packageWidthCm: row.packageWidthCm,
        packageStatus: row.packageStatus,
        stepId: row.stepId,
        stepStatus: row.stepStatus,
        stepDescription: row.stepDescription,
        fromRelayPointId: fromRelayPoint.id,
        fromRelayPointName: fromRelayPoint.name,
        fromRelayPointCity: fromRelayPoint.city,
        toRelayPointId: toRelayPoint.id,
        toRelayPointName: toRelayPoint.name,
        toRelayPointCity: toRelayPoint.city,
        authority,
        priceFcfa: Number(row.stepPriceFcfa ?? 0),
        paidBy: row.stepPaidBy ?? 'FREE',
      });
    }

    return tasks;
  }

  private async resolveAuthority(
    pricingRefs: Array<Record<string, unknown>>,
    fromRelayPoint: RelayPoint,
    toRelayPoint: RelayPoint,
  ): Promise<TransportTaskAuthority> {
    const metadataAgencyRef = pricingRefs.find((ref) => (
      ref._transportResolution === 'AGENCY_ASSIGNMENT' && typeof ref._agencyId === 'string'
    ));
    if (metadataAgencyRef?._agencyId) {
      return {
        mode: 'agency',
        agencyId: String(metadataAgencyRef._agencyId),
        agencyName: typeof metadataAgencyRef._agencyName === 'string' ? metadataAgencyRef._agencyName : null,
      };
    }

    const pricingAgencyRef = pricingRefs.find((ref) => (
      ref.scopeType === 'AGENCY' && typeof ref.scopeId === 'string'
    ));
    if (pricingAgencyRef?.scopeId) {
      return { mode: 'agency', agencyId: String(pricingAgencyRef.scopeId) };
    }

    const [fromAgencyId, toAgencyId] = await Promise.all([
      this.agencyRepository.findAgencyByRelayPointId(fromRelayPoint.id),
      this.agencyRepository.findAgencyByRelayPointId(toRelayPoint.id),
    ]);

    if (fromAgencyId && toAgencyId && fromAgencyId === toAgencyId) {
      const agency = await this.agencyRepository.findById(fromAgencyId);
      return { mode: 'agency', agencyId: fromAgencyId, agencyName: agency?.name ?? null };
    }

    return { mode: 'claim' };
  }

  private isTransporterEligibleForTask(
    transporter: Transporter,
    task: TransportTaskSummary,
  ): boolean {
    if (!transporter.isAvailable || transporter.status !== 'LIBRE') {
      return false;
    }

    if (
      transporter.capacityWeightGrams < task.packageWeightGrams ||
      transporter.capacityHeightCm < task.packageHeightCm ||
      transporter.capacityWidthCm < task.packageWidthCm
    ) {
      return false;
    }

    const fromCityKey = this.toCityKey(task.fromRelayPointCity);
    const toCityKey = this.toCityKey(task.toRelayPointCity);
    return transporter.zones.includes(fromCityKey) && transporter.zones.includes(toCityKey);
  }

  private toCityKey(city: string): string {
    return `${DEFAULT_COUNTRY_CODE}:${city.toLowerCase().trim()}`;
  }
}
