import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ValidationPipe,
  UsePipes,
  ForbiddenException,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse } from '@nestjs/swagger';
import { Roles, CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { TransporterService } from '../services/transporter.service';
import { CreateTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';

@ApiTags('Transporters')
@ApiBearerAuth('access-token')
@Controller('transporters')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class TransporterController {
  constructor(private readonly transporterService: TransporterService) { }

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
}
