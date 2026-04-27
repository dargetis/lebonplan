import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  KycContractActorType,
  KycContractTemplateService,
} from '../services/kyc-contract-template.service';

@ApiTags('KYC Contracts')
@ApiBearerAuth('access-token')
@Controller('kyc/contracts')
export class KycContractTemplateController {
  constructor(private readonly kycContractTemplateService: KycContractTemplateService) {}

  @Get(':actorType/template')
  @ApiOperation({
    summary: 'Télécharger le modèle PDF de contrat KYC pour un type d’acteur',
  })
  @ApiParam({
    name: 'actorType',
    enum: ['transporter', 'relay-point', 'agency'],
    description: 'Type d’acteur pour lequel télécharger le modèle de contrat',
  })
  @ApiResponse({
    status: 200,
    description: 'PDF du modèle de contrat renvoyé avec succès',
  })
  @ApiResponse({ status: 401, description: 'Authentification requise' })
  @ApiResponse({ status: 404, description: 'Type ou fichier de contrat introuvable' })
  async downloadTemplate(
    @Param('actorType') actorType: KycContractActorType,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.kycContractTemplateService.getTemplate(actorType);

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.filename)}"`);
    res.send(file.content);
  }
}
