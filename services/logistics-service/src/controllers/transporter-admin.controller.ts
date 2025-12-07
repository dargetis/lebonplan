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
  Req
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse } from '@nestjs/swagger';
import { Roles, CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { TransporterService } from '../services/transporter.service';
import { CreateTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';
import { LoggerService } from '@lebonplan/shared-logging';

@ApiTags('Transporters Administration')
@ApiBearerAuth('access-token')
@Controller('admin/transporters')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class TransporterAdminController {
  constructor(
    private readonly transporterService: TransporterService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Lister tous les transporteurs (admin uniquement)' })
  @ApiResponse({ status: 200, description: 'Liste de tous les transporteurs' })
  async findAll(
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Getting all transporters (admin)', { adminId: user.id });
    return this.transporterService.findAll();
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Obtenir un transporteur par ID (admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du transporteur' })
  @ApiResponse({ status: 200, description: 'Transporteur récupéré avec succès' })
  @ApiResponse({ status: 404, description: 'Transporteur introuvable' })
  async findById(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Getting transporter by ID (admin)', { transporterId: id, adminId: user.id });
    return this.transporterService.findById(id);
  }

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Créer un nouveau transporteur (admin uniquement)' })
  @ApiResponse({ status: 201, description: 'Transporteur créé avec succès' })
  async create(
    @Body() createDto: CreateTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Creating transporter (admin)', { adminId: user.id, createDto });
    return this.transporterService.create(createDto);
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Mettre à jour un transporteur (admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du transporteur' })
  @ApiResponse({ status: 200, description: 'Transporteur mis à jour avec succès' })
  @ApiResponse({ status: 404, description: 'Transporteur introuvable' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Updating transporter (admin)', { transporterId: id, adminId: user.id });
    return this.transporterService.update(id, updateDto);
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Supprimer un transporteur (admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du transporteur' })
  @ApiResponse({ status: 200, description: 'Transporteur supprimé avec succès' })
  @ApiResponse({ status: 404, description: 'Transporteur introuvable' })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Deleting transporter (admin)', { transporterId: id, adminId: user.id });
    await this.transporterService.delete(id);
    return { message: 'Transporter deleted successfully' };
  }
}
