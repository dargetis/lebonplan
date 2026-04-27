import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { type StorageRegistry } from '@lebonplan/shared-storage';
import { LOGISTICS_STORAGE_REGISTRY } from './logistics-storage-registry.provider';

export type KycContractActorType = 'transporter' | 'relay-point' | 'agency';

type ContractTemplateDescriptor = {
  filename: string;
  fallbackDisplayName: string;
};

const CONTRACT_TEMPLATE_FILES: Record<KycContractActorType, ContractTemplateDescriptor> = {
  transporter: {
    filename: 'transporter-responsibility-template.pdf',
    fallbackDisplayName: 'contrat-partenaire-transporteur-lebonplan.pdf',
  },
  'relay-point': {
    filename: 'relay-point-responsibility-template.pdf',
    fallbackDisplayName: 'contrat-partenaire-point-relais-lebonplan.pdf',
  },
  agency: {
    filename: 'agency-responsibility-template.pdf',
    fallbackDisplayName: 'contrat-partenaire-agence-lebonplan.pdf',
  },
};

@Injectable()
export class KycContractTemplateService {
  private readonly contractsDiskName = process.env.LOGISTICS_CONTRACT_TEMPLATES_DISK_NAME || 'logistics-contract-templates-private';

  constructor(
    private readonly logger: LoggerService,
    @Inject(LOGISTICS_STORAGE_REGISTRY)
    private readonly storage: StorageRegistry,
  ) {}

  private resolveTemplatesRoot(): string {
    const configuredRoot = process.env.LOGISTICS_CONTRACT_TEMPLATES_ROOT;
    const candidates = [
      configuredRoot,
      path.join(process.cwd(), 'services', 'logistics-service', 'assets', 'contracts'),
      path.join(process.cwd(), 'assets', 'contracts'),
    ].filter((value): value is string => !!value);

    const resolved = candidates.find((candidate) => existsSync(candidate));
    if (!resolved) {
      throw new NotFoundException('Dossier des contrats KYC introuvable');
    }

    return resolved;
  }

  async getTemplate(actorType: KycContractActorType): Promise<{
    content: Buffer;
    contentType: string;
    filename: string;
  }> {
    const template = CONTRACT_TEMPLATE_FILES[actorType];
    if (!template) {
      throw new NotFoundException(`Type de contrat KYC inconnu: ${actorType}`);
    }

    const root = this.resolveTemplatesRoot();
    const filePath = path.join(root, template.filename);

    if (!existsSync(filePath)) {
      this.logger.error('KYC contract template missing', new Error('Missing KYC contract template'), {
        actorType,
        filePath,
      });
      throw new NotFoundException(`Contrat KYC introuvable pour ${actorType}`);
    }

    const payload = await this.storage.disk(this.contractsDiskName).read(template.filename);

    return {
      content: payload.content,
      contentType: payload.contentType || 'application/pdf',
      filename: template.fallbackDisplayName,
    };
  }
}
