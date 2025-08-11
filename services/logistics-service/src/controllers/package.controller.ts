import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Res,
  HttpStatus,
  ValidationPipe,
  UsePipes,
  NotFoundException,
  Req
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth
} from '@nestjs/swagger';
import { Response } from 'express';
import { PackageService } from '../services/package.service';
import { TrackingService, PackageTracking } from '../services/tracking.service';
import { QRCodeService } from '../services/qrcode.service';
import { 
  CreatePackageDto, 
  UpdatePackageStatusDto, 
  PackageResponseDto,
  TrackingResponseDto,
  PackageStatus
} from '../dto/package.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import * as path from 'path';
import * as fs from 'fs/promises';

@ApiTags('Packages')
@ApiBearerAuth('access-token')
@Controller('packages')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class PackageController {
  constructor(
    private readonly packageService: PackageService,
    private readonly trackingService: TrackingService,
    private readonly qrCodeService: QRCodeService,
    private readonly logger: LoggerService
  ) {}

  @Post()
  @ApiOperation({ 
    summary: 'Créer un package manuellement',
    description: 'Crée un nouveau package avec génération automatique de QR code sécurisé'
  })
  @ApiBody({ type: CreatePackageDto })
  @ApiResponse({
    status: 201,
    description: 'Package créé avec succès',
    type: PackageResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Données invalides'
  })
  async createPackage(
    @Body() createPackageDto: CreatePackageDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<PackageResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);
    
    try {
      logger.info('Creating package manually via API', { 
        orderId: createPackageDto.orderId,
        userId: userId,
        requestPayload: JSON.stringify(createPackageDto),
        userInfo: JSON.stringify(user)
      });

      const createdPackage = await this.packageService.createPackage({
        ...createPackageDto,
        // L'utilisateur authentifié est considéré comme le créateur
        // (peut être vendeur, admin, ou autre selon les règles business)
      });

      logger.info('Package created successfully via API', {
        packageId: createdPackage.id,
        trackingCode: createdPackage.code,
        userId
      });

      return {
        id: createdPackage.id,
        code: createdPackage.code,
      orderId: createdPackage.orderId,
      sellerId: createdPackage.sellerId,
      buyerId: createdPackage.buyerId,
      status: createdPackage.status as PackageStatus,
      weight: parseFloat(createdPackage.weight),
      height: parseFloat(createdPackage.height),
      width: parseFloat(createdPackage.width),
      description: createdPackage.description,
      qrCodePath: createdPackage.qrCodePath,
      createdAt: createdPackage.createdAt,
      updatedAt: createdPackage.updatedAt
    };
    } catch (error) {
      logger.error('FAILED to create package via API - DETAILED ERROR', {
        error: error.message,
        stack: error.stack,
        requestPayload: JSON.stringify(createPackageDto),
        userId,
        userInfo: JSON.stringify(user)
      });
      throw error;
    }
  }

  @Get(':trackingCode/tracking')
  @ApiOperation({
    summary: 'Obtenir le suivi complet d\'un package',
    description: 'Récupère l\'historique complet des événements de suivi pour un code de tracking donné'
  })
  @ApiParam({
    name: 'trackingCode',
    description: 'Code de tracking unique du package (format: LBP-YYYYMMDD-XXXXXX)',
    example: 'LBP-20250811-ABC123'
  })
  @ApiResponse({
    status: 200,
    description: 'Informations de suivi récupérées',
    type: TrackingResponseDto
  })
  @ApiResponse({
    status: 404,
    description: 'Package non trouvé'
  })
  async getPackageTracking(
    @Param('trackingCode') trackingCode: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<TrackingResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);
    
    logger.info('Getting package tracking via API', { 
      trackingCode, 
      userId 
    });

    const tracking = await this.trackingService.getPackageTracking(trackingCode);
    if (!tracking) {
      throw new NotFoundException(`Package with tracking code ${trackingCode} not found`);
    }

    return {
      packageId: tracking.packageId,
      trackingCode: tracking.trackingCode,
      currentStatus: tracking.currentStatus,
      currentLocation: tracking.currentLocation,
      estimatedDelivery: tracking.estimatedDelivery,
      events: tracking.events.map(event => ({
        step: event.step,
        status: event.status,
        timestamp: event.timestamp,
        location: event.location,
        scannerId: event.scannerId,
        scannerRole: event.scannerRole,
        estimatedNext: event.estimatedNext
      })),
      lastUpdate: tracking.lastUpdate
    };
  }

  @Get(':trackingCode/qrcode')
  @ApiOperation({
    summary: 'Télécharger le QR code d\'un package',
    description: 'Récupère l\'image QR code sécurisé pour un code de tracking donné'
  })
  @ApiParam({
    name: 'trackingCode',
    description: 'Code de tracking unique du package',
    example: 'LBP-20250811-ABC123'
  })
  @ApiResponse({
    status: 200,
    description: 'Image QR code',
    content: {
      'image/png': {
        schema: {
          type: 'string',
          format: 'binary'
        }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Package ou QR code non trouvé'
  })
  async getPackageQRCode(
    @Param('trackingCode') trackingCode: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Res() res: Response
  ): Promise<void> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);
    
    logger.info('Getting package QR code via API', { 
      trackingCode, 
      userId 
    });

    const qrCodePath = await this.qrCodeService.getQRCodePath(trackingCode);
    if (!qrCodePath) {
      throw new NotFoundException(`QR code not found for package ${trackingCode}`);
    }

    const fullPath = path.join(process.cwd(), qrCodePath);
    
    try {
      await fs.access(fullPath);
      
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `attachment; filename="qr-${trackingCode}.png"`);
      res.sendFile(fullPath);
      
      logger.info('QR code served successfully', { trackingCode, path: qrCodePath });
    } catch (error) {
      logger.warn('QR code file not accessible', { trackingCode, path: fullPath });
      throw new NotFoundException(`QR code file not found for package ${trackingCode}`);
    }
  }

  @Put(':id/status')
  @ApiOperation({
    summary: 'Mettre à jour le statut d\'un package',
    description: 'Met à jour le statut d\'un package et enregistre l\'événement de tracking'
  })
  @ApiParam({
    name: 'id',
    description: 'ID unique du package',
    example: 'uuid-v4-string'
  })
  @ApiBody({ type: UpdatePackageStatusDto })
  @ApiResponse({
    status: 200,
    description: 'Statut mis à jour avec succès',
    type: PackageResponseDto
  })
  @ApiResponse({
    status: 404,
    description: 'Package non trouvé'
  })
  @ApiResponse({
    status: 400,
    description: 'Statut invalide'
  })
  async updatePackageStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdatePackageStatusDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<PackageResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);
    
    logger.info('Updating package status via API', { 
      packageId: id, 
      newStatus: updateStatusDto.status,
      userId 
    });

    // Update via tracking service for proper event logging
    await this.trackingService.updatePackageStatus(
      id,
      updateStatusDto.status,
      updateStatusDto.scannerId,
      updateStatusDto.scannerRole,
      updateStatusDto.location
    );

    // Get updated package
    const updatedPackage = await this.packageService.getPackageById(id);

    return {
      id: updatedPackage.id,
      code: updatedPackage.code,
      orderId: updatedPackage.orderId,
      sellerId: updatedPackage.sellerId,
      buyerId: updatedPackage.buyerId,
      status: updatedPackage.status as PackageStatus,
      weight: parseFloat(updatedPackage.weight),
      height: parseFloat(updatedPackage.height),
      width: parseFloat(updatedPackage.width),
      description: updatedPackage.description,
      qrCodePath: updatedPackage.qrCodePath,
      createdAt: updatedPackage.createdAt,
      updatedAt: updatedPackage.updatedAt
    };
  }
}