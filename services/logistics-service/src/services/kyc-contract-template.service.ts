import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { STORAGE, type StorageRegistry } from '@lebonplan/shared-storage';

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
  private readonly contractsDiskName = process.env.LOGISTICS_CONTRACT_TEMPLATES_DISK_NAME || 'contracts';

  constructor(
    private readonly logger: LoggerService,
    @Inject(STORAGE)
    private readonly storage: StorageRegistry,
  ) {}

  async getTemplate(actorType: KycContractActorType): Promise<{
    content: Buffer;
    contentType: string;
    filename: string;
  }> {
    const template = CONTRACT_TEMPLATE_FILES[actorType];
    if (!template) {
      throw new NotFoundException(`Type de contrat KYC inconnu: ${actorType}`);
    }

    const disk = this.storage.disk(this.contractsDiskName);
    if (!(await disk.exists(template.filename))) {
      this.logger.error('KYC contract template missing', new Error('Missing KYC contract template'), {
        actorType,
        filename: template.filename,
        diskName: this.contractsDiskName,
      });
      throw new NotFoundException(`Contrat KYC introuvable pour ${actorType}`);
    }

    const payload = await disk.read(template.filename);

    return {
      content: payload.content,
      contentType: payload.contentType || 'application/pdf',
      filename: template.fallbackDisplayName,
    };
  }
}
