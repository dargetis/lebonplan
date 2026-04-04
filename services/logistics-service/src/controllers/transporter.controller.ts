import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  ForbiddenException,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse, ApiBody } from '@nestjs/swagger';
import { Roles, CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { TransporterService } from '../services/transporter.service';
import { BecomeTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';

@ApiTags('Transporters')
@ApiBearerAuth('access-token')
@Controller('transporters')
export class TransporterController {
  constructor(private readonly transporterService: TransporterService) { }

  @Post('become')
  @Roles('transporter')
  @ApiOperation({
    summary: 'Devenir transporteur — créer son profil véhicule',
    description:
      '**Contexte** : Appelé par un utilisateur qui a déjà le rôle `transporter` mais qui n’a pas encore de véhicule associé (ex. page « Devenir transporteur »).\n\n' +
      '**Comportement** :\n' +
      '- Crée un transporteur (véhicule) avec les données envoyées.\n' +
      '- Associe automatiquement ce transporteur à l’utilisateur connecté : le champ `representantId` du body est **ignoré** et remplacé par l’ID de l’utilisateur courant.\n' +
      '- Le payload est le même que pour la création admin (CreateTransporterDto), sans attribution de rôle (seul un admin peut attribuer le rôle).\n\n' +
      '**Authentification** : JWT requis. Rôle requis : `transporter`.',
  })
  @ApiBody({
    type: BecomeTransporterDto,
    description:
      'Données du transporteur (nom, type, capacités, zones, contact, etc.). Le backend rattache automatiquement la création à l’utilisateur connecté.',
  })
  @ApiResponse({
    status: 201,
    description: 'Transporteur créé avec succès. Retourne l’entité transporteur créée (id, name, type, capacités, representantId = utilisateur connecté, etc.).',
  })
  @ApiResponse({ status: 400, description: 'Données invalides (validation du body : champs requis, types, limites).' })
  @ApiResponse({ status: 401, description: 'Non authentifié (token absent ou invalide).' })
  @ApiResponse({ status: 403, description: 'Accès refusé : l’utilisateur n’a pas le rôle transporteur.' })
  async becomeTransporter(
    @Body() dto: BecomeTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const userId = String(user.id);
    const payload = { ...dto, representantId: userId };
    return this.transporterService.create(payload);
  }

  @Get('by-representant/:representantId')
  @Roles('transporter', 'admin')
  @ApiOperation({
    summary: 'Obtenir les transporteurs gérés par un représentant',
    description: 'Récupère tous les transporteurs gérés par un représentant spécifique. Un transporteur ne peut consulter que ses propres véhicules.'
  })
  @ApiParam({
    name: 'representantId',
    description: 'ID du représentant (user ID from users-service)',
    example: 'user-uuid-123'
  })
  @ApiResponse({
    status: 200,
    description: 'Transporteurs du représentant récupérés avec succès'
  })
  @ApiResponse({
    status: 403,
    description: 'Accès refusé - Vous ne pouvez consulter que vos propres transporteurs'
  })
  async getTransportersByRepresentant(
    @Param('representantId') representantId: string,
    @CurrentUser() user: AuthPayload,
  ) {
    // Vérifier que le user demande SES propres transporteurs (sauf admin)
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(user.id) !== representantId) {
      throw new ForbiddenException('Vous ne pouvez consulter que vos propres transporteurs');
    }

    return this.transporterService.getTransportersByRepresentant(representantId);
  }

  @Put(':id')
  @Roles('transporter', 'admin')
  @ApiOperation({
    summary: 'Mettre à jour un transporteur',
    description:
      'Met à jour le profil d’un transporteur. Un transporteur non admin ne peut modifier que ses propres véhicules.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID du transporteur',
    example: 'uuid-v4-string',
  })
  @ApiResponse({
    status: 200,
    description: 'Transporteur mis à jour avec succès',
  })
  @ApiResponse({
    status: 403,
    description: 'Accès refusé si le transporteur ne vous appartient pas',
  })
  async updateTransporter(
    @Param('id') id: string,
    @Body() dto: UpdateTransporterDto,
    @CurrentUser() user: AuthPayload,
  ) {
    const existing = await this.transporterService.findById(id);

    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(existing.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez modifier que vos propres transporteurs');
    }

    const payload = isAdmin ? dto : { ...dto, representantId: undefined };
    return this.transporterService.update(id, payload);
  }

}
