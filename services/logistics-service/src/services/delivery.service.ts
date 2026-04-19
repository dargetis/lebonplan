import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DeliveryRepository } from '../repositories/delivery.repository';
import { PackageRepository } from '../repositories/package.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { NewDelivery, Delivery } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';
import { DeliveryStatus } from './delivery-status.resolver';

@Injectable()
export class DeliveryService {
  constructor(
    private readonly deliveryRepo: DeliveryRepository,
    private readonly packageRepo: PackageRepository,
    private readonly transporterRepo: TransporterRepository,
    private readonly relayPointRepo: RelayPointRepository,
    private readonly logger: LoggerService
  ) { }

  async createDelivery(packageId: string): Promise<Delivery> {
    this.logger.info('Creating delivery', { packageId });

    // Verify package exists
    const pkg = await this.packageRepo.findById(packageId);
    if (!pkg) {
      throw new NotFoundException(`Package with ID ${packageId} not found`);
    }

    // Check if delivery already exists for this package
    const existingDelivery = await this.deliveryRepo.findByPackageId(packageId);
    if (existingDelivery) {
      throw new BadRequestException(`Delivery already exists for package ${packageId}`);
    }

    const deliveryData: NewDelivery = {
      packageId,
      estimatedEnd: this.calculateEstimatedDeliveryTime()
    };

    const newDelivery = await this.deliveryRepo.create(deliveryData);

    this.logger.info('Delivery created successfully', {
      deliveryId: newDelivery.id,
      packageId
    });

    return newDelivery;
  }

  async getDeliveriesByOrderId(orderId: string): Promise<Delivery[]> {
    this.logger.info('Getting deliveries by order ID', { orderId });
    return await this.deliveryRepo.findByOrderId(orderId);
  }

  async getDeliveryById(id: string): Promise<Delivery> {
    const delivery = await this.deliveryRepo.findById(id);
    if (!delivery) {
      throw new NotFoundException(`Delivery with ID ${id} not found`);
    }
    return delivery;
  }

  async getDeliveryByPackageId(packageId: string): Promise<Delivery> {
    const delivery = await this.deliveryRepo.findByPackageId(packageId);
    if (!delivery) {
      throw new NotFoundException(`Delivery for package ${packageId} not found`);
    }
    return delivery;
  }

  // Deprecated: Use step-based queries instead
  // async getDeliveriesByTransporterId(transporterId: string): Promise<Delivery[]> {
  //   return await this.deliveryRepo.findByTransporterId(transporterId);
  // }

  // Deprecated: Use step-based transport assignment instead
  // Transporters are now managed through delivery steps, not direct assignment
  // async assignTransporter(deliveryId: string, transporterId: string): Promise<Delivery> {
  //   // Use StepManagementService to create TRANSPORTER steps instead
  //   throw new BadRequestException('Use step-based transport assignment through delivery steps');
  // }

  async startDelivery(deliveryId: string): Promise<Delivery> {
    const delivery = await this.getDeliveryById(deliveryId);
    if (delivery.status !== DeliveryStatus.PENDING) {
      throw new BadRequestException(`Cannot start delivery with status ${delivery.status}`);
    }

    this.logger.info('Delivery started', { deliveryId });

    return delivery;
  }

  async completeDelivery(deliveryId: string): Promise<Delivery> {
    const delivery = await this.getDeliveryById(deliveryId);
    if (delivery.status !== DeliveryStatus.IN_PROGRESS) {
      throw new BadRequestException(`Cannot complete delivery with status ${delivery.status}`);
    }

    // Update package status to delivered
    await this.packageRepo.updateStatus(delivery.packageId, 'DELIVERED');

    // Note: Transporters are now managed through delivery steps

    this.logger.info('Delivery completed', {
      deliveryId,
      packageId: delivery.packageId
    });

    return delivery;
  }

  async updateEstimatedDeliveryTime(deliveryId: string, newEstimatedEnd: Date): Promise<Delivery> {
    const updatedDelivery = await this.deliveryRepo.updateEstimatedEnd(deliveryId, newEstimatedEnd);
    if (!updatedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    this.logger.info('Delivery estimated time updated', {
      deliveryId,
      newEstimatedEnd
    });

    return updatedDelivery;
  }

  async getActiveDeliveries(): Promise<Delivery[]> {
    return await this.deliveryRepo.findActiveDeliveries();
  }

  async getPendingDeliveries(): Promise<Delivery[]> {
    return await this.deliveryRepo.findPendingDeliveries();
  }

  async getAllDeliveries(
    limit: number = 10,
    offset: number = 0,
    status?: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
  ): Promise<Delivery[]> {
    this.logger.info('Getting all deliveries (admin)', { limit, offset, status });
    return await this.deliveryRepo.findAll(limit, offset, status);
  }

  async countDeliveries(status?: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'): Promise<number> {
    return await this.deliveryRepo.count(status);
  }

  async failDelivery(deliveryId: string, reason: string): Promise<Delivery> {
    const delivery = await this.getDeliveryById(deliveryId);

    // Update package status to returned
    await this.packageRepo.updateStatus(delivery.packageId, 'RETURNED');

    // Note: Transporters are now managed through delivery steps

    this.logger.info('Delivery marked as failed', {
      deliveryId,
      reason
    });

    return delivery;
  }

  private calculateEstimatedDeliveryTime(): Date {
    // Default estimation: 2 days from now
    const estimatedDate = new Date();
    estimatedDate.setDate(estimatedDate.getDate() + 2);
    return estimatedDate;
  }

  private calculateEstimatedDeliveryTimeWithTransporter(transporterType: string): Date {
    const estimatedDate = new Date();

    // Adjust estimation based on transporter type
    switch (transporterType) {
      case 'MOTO':
        estimatedDate.setHours(estimatedDate.getHours() + 4); // 4 hours
        break;
      case 'TAXI':
        estimatedDate.setHours(estimatedDate.getHours() + 6); // 6 hours
        break;
      case 'AGENCEDEVOYAGES':
        estimatedDate.setDate(estimatedDate.getDate() + 1); // 1 day
        break;
      default:
        estimatedDate.setDate(estimatedDate.getDate() + 2); // 2 days default
    }

    return estimatedDate;
  }

  async findByPackageId(packageId: string): Promise<Delivery | null> {
    return await this.deliveryRepo.findByPackageId(packageId);
  }

  async findById(id: string): Promise<Delivery | null> {
    return await this.deliveryRepo.findById(id);
  }

  /**
   * Get delivery steps where transporter is involved (handler or recipient)
   * For /my-deliveries page (Transporter role)
   */
  async getStepsByTransporterIds(
    transporterIds: string[],
    statusFilter?: 'current' | 'history' | 'all'
  ): Promise<any[]> {
    this.logger.info('Getting steps for transporters', { transporterIds, statusFilter });

    if (transporterIds.length === 0) {
      return [];
    }

    return await this.deliveryRepo.findStepsByTransporterIds(transporterIds, statusFilter);
  }

  async getPackageSummariesByTransporterIds(
    transporterIds: string[],
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    const relevantRows = await this.deliveryRepo.findRelevantDeliveriesByTransporterIds(
      transporterIds,
      statusFilter,
    );

    return this.buildPackageSummaries(relevantRows, {
      transporterIds,
      relayPointIds: [],
      scope: 'transporter',
    });
  }

  async getPackageSummariesByRelayPointIds(
    relayPointIds: string[],
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    const relevantRows = await this.deliveryRepo.findRelevantDeliveriesByRelayPointIds(
      relayPointIds,
      statusFilter,
    );

    return this.buildPackageSummaries(relevantRows, {
      transporterIds: [],
      relayPointIds,
      scope: 'relay_point',
    });
  }

  async getPackageSummariesByAgencyScope(
    transporterIds: string[],
    relayPointIds: string[],
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    const relevantRows = await this.deliveryRepo.findRelevantDeliveriesByAgencyScope(
      transporterIds,
      relayPointIds,
      statusFilter,
    );

    return this.buildPackageSummaries(relevantRows, {
      transporterIds,
      relayPointIds,
      scope: 'agency',
    });
  }

  private async buildPackageSummaries(
    relevantRows: any[],
    scope: {
      transporterIds: string[];
      relayPointIds: string[];
      scope: 'transporter' | 'relay_point' | 'agency';
    },
  ): Promise<any[]> {
    if (relevantRows.length === 0) {
      return [];
    }

    const uniqueDeliveryIds = Array.from(new Set(relevantRows.map((row) => row.deliveryId)));
    const stepsRows = await this.deliveryRepo.findStepsByDeliveryIds(uniqueDeliveryIds);

    const transporterIdsInSteps = new Set<string>();
    const relayPointIdsInSteps = new Set<string>();

    for (const row of stepsRows) {
      if (row.stepHandlerType === 'TRANSPORTER') {
        transporterIdsInSteps.add(row.stepHandlerId);
      }
      if (row.stepRecipientType === 'TRANSPORTER') {
        transporterIdsInSteps.add(row.stepRecipientId);
      }
      if (row.stepHandlerType === 'RELAY_POINT') {
        relayPointIdsInSteps.add(row.stepHandlerId);
      }
      if (row.stepRecipientType === 'RELAY_POINT') {
        relayPointIdsInSteps.add(row.stepRecipientId);
      }
      if (row.stepRelayPointId) {
        relayPointIdsInSteps.add(row.stepRelayPointId);
      }
    }

    const [transporters, relayPoints] = await Promise.all([
      this.transporterRepo.findByIds(Array.from(transporterIdsInSteps)),
      this.relayPointRepo.findByIds(Array.from(relayPointIdsInSteps)),
    ]);

    const transporterMap = new Map(transporters.map((item) => [item.id, item]));
    const relayPointMap = new Map(relayPoints.map((item) => [item.id, item]));

    const stepsByDelivery = new Map<string, any[]>();
    for (const row of stepsRows) {
      const list = stepsByDelivery.get(row.deliveryId) ?? [];
      list.push(row);
      stepsByDelivery.set(row.deliveryId, list);
    }

    const summaryByDelivery = new Map<string, any>();
    for (const row of relevantRows) {
      if (!summaryByDelivery.has(row.deliveryId)) {
        summaryByDelivery.set(row.deliveryId, row);
      }
    }

    return uniqueDeliveryIds
      .map((deliveryId) => {
        const summary = summaryByDelivery.get(deliveryId);
        const orderedSteps = this.orderSteps(stepsByDelivery.get(deliveryId) ?? []).map((step, index) =>
          this.enrichStep(step, index, transporterMap, relayPointMap),
        );
        const focusStep = this.selectFocusStep(orderedSteps, scope);
        const currentStep = orderedSteps.find((step) => step.stepStatus === 'active')
          ?? orderedSteps.find((step) => step.stepStatus === 'pending')
          ?? orderedSteps[orderedSteps.length - 1]
          ?? null;

        return {
          deliveryId,
          deliveryStatus: summary.deliveryStatus,
          deliveryCreatedAt: summary.deliveryCreatedAt,
          deliveryStartedAt: summary.deliveryStartedAt,
          deliveryEstimatedEnd: summary.deliveryEstimatedEnd,
          deliveryCompletedAt: summary.deliveryCompletedAt,
          packageId: summary.packageId,
          packageCode: summary.packageCode,
          packageDescription: summary.packageDescription,
          packageWeightGrams: summary.packageWeightGrams,
          packageHeightCm: summary.packageHeightCm,
          packageWidthCm: summary.packageWidthCm,
          packageStatus: summary.packageStatus,
          packageSellerId: summary.packageSellerId,
          packageBuyerId: summary.packageBuyerId,
          packageInitialRelayPointId: summary.packageInitialRelayPointId,
          packageFinalRelayPointId: summary.packageFinalRelayPointId,
          packageInitialRelayPointName: summary.packageInitialRelayPointId
            ? relayPointMap.get(summary.packageInitialRelayPointId)?.name ?? null
            : null,
          packageFinalRelayPointName: summary.packageFinalRelayPointId
            ? relayPointMap.get(summary.packageFinalRelayPointId)?.name ?? null
            : null,
          currentStep,
          focusStep,
          steps: orderedSteps,
        };
      })
      .filter(Boolean);
  }

  private orderSteps(steps: any[]): any[] {
    if (steps.length <= 1) {
      return steps;
    }

    const byId = new Map(steps.map((step) => [step.stepId, step]));
    const first = steps.find((step) => !step.previousStepId) ?? steps[0];
    const ordered: any[] = [];
    const visited = new Set<string>();
    let cursor: any = first;

    while (cursor && !visited.has(cursor.stepId)) {
      ordered.push(cursor);
      visited.add(cursor.stepId);
      cursor = cursor.nextStepId ? byId.get(cursor.nextStepId) : null;
    }

    const remaining = steps.filter((step) => !visited.has(step.stepId));
    remaining.sort(
      (a, b) =>
        new Date(a.stepCreatedAt).getTime() - new Date(b.stepCreatedAt).getTime(),
    );

    return [...ordered, ...remaining];
  }

  private enrichStep(
    step: any,
    index: number,
    transporterMap: Map<string, any>,
    relayPointMap: Map<string, any>,
  ) {
    return {
      ...step,
      sequence: index + 1,
      handlerLabel: this.resolveActorLabel(step.stepHandlerType, step.stepHandlerId, transporterMap, relayPointMap),
      recipientLabel: this.resolveActorLabel(
        step.stepRecipientType,
        step.stepRecipientId,
        transporterMap,
        relayPointMap,
      ),
      relayPointName: step.stepRelayPointId
        ? relayPointMap.get(step.stepRelayPointId)?.name ?? null
        : null,
      relayPointCity: step.stepRelayPointId
        ? relayPointMap.get(step.stepRelayPointId)?.city ?? null
        : null,
      relayPointAddress: step.stepRelayPointId
        ? relayPointMap.get(step.stepRelayPointId)?.address ?? null
        : null,
    };
  }

  private resolveActorLabel(
    type: string,
    actorId: string,
    transporterMap: Map<string, any>,
    relayPointMap: Map<string, any>,
  ): string {
    if (type === 'TRANSPORTER') {
      return transporterMap.get(actorId)?.name ?? 'Transporteur';
    }

    if (type === 'RELAY_POINT') {
      return relayPointMap.get(actorId)?.name ?? 'Point relais';
    }

    if (type === 'SELLER') {
      return 'Vendeur';
    }

    if (type === 'BUYER') {
      return 'Acheteur';
    }

    return type;
  }

  private selectFocusStep(
    steps: any[],
    scope: {
      transporterIds: string[];
      relayPointIds: string[];
      scope: 'transporter' | 'relay_point' | 'agency';
    },
  ) {
    const relevant = steps.filter((step) => this.isStepRelevantToScope(step, scope));
    if (relevant.length === 0) {
      return steps[0] ?? null;
    }

    const weight = (status: string) => {
      if (status === 'active') return 400;
      if (status === 'pending') return 300;
      if (status === 'completed') return 200;
      if (status === 'failed') return 100;
      return 50;
    };

    return [...relevant].sort((a, b) => weight(b.stepStatus) - weight(a.stepStatus))[0];
  }

  private isStepRelevantToScope(
    step: any,
    scope: {
      transporterIds: string[];
      relayPointIds: string[];
      scope: 'transporter' | 'relay_point' | 'agency';
    },
  ) {
    const transporterMatch =
      (step.stepHandlerType === 'TRANSPORTER' && scope.transporterIds.includes(step.stepHandlerId))
      || (step.stepRecipientType === 'TRANSPORTER' && scope.transporterIds.includes(step.stepRecipientId));

    const relayPointMatch =
      (step.stepHandlerType === 'RELAY_POINT' && scope.relayPointIds.includes(step.stepHandlerId))
      || (step.stepRecipientType === 'RELAY_POINT' && scope.relayPointIds.includes(step.stepRecipientId))
      || (step.stepRelayPointId && scope.relayPointIds.includes(step.stepRelayPointId));

    if (scope.scope === 'transporter') {
      return transporterMatch;
    }

    if (scope.scope === 'relay_point') {
      return relayPointMatch;
    }

    return transporterMatch || relayPointMatch;
  }
}
