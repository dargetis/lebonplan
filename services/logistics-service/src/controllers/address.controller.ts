import { Controller, Post, Body, Get, Query, Patch, Param, Delete, UsePipes, ValidationPipe, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { AddressService } from '../services/address.service';
import { CreateAddressDto, UpdateAddressDto } from '../dto/address.dto';
import { Address } from '../database/schema';

/**
 * Helper function to check if a user is an admin
 */
function isAdmin(user: AuthPayload): boolean {
  if (!user.roles || !Array.isArray(user.roles)) {
    return false;
  }
  // Support both string array and object array formats
  return user.roles.some((role: string | { roleName?: string }) => {
    if (typeof role === 'string') {
      return role === 'admin';
    }
    return role.roleName === 'admin';
  });
}

@ApiTags('Address')
@Controller('addresses')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class AddressController {
  constructor(
    private readonly addressService: AddressService,
    private readonly logger: LoggerService
  ) { }
  @Post()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Créer une adresse normalisée à partir d\'un Google Place ID' })
  @ApiQuery({ name: 'userId', required: false, description: 'ID utilisateur cible (admin uniquement). Si fourni, l\'adresse est créée pour cet utilisateur.' })
  @ApiResponse({
    status: 201,
    description: 'Adresse créée avec succès',
    type: Object
  })
  @ApiResponse({ status: 400, description: 'Place ID invalide ou échec de création de l\'adresse' })
  @ApiResponse({ status: 403, description: 'Interdit - Seuls les admins peuvent créer une adresse pour un autre utilisateur' })
  async createAddress(
    @Body() dto: CreateAddressDto,
    @CurrentUser() user: AuthPayload,
    @Query('userId') targetUserId?: string
  ): Promise<Address> {
    const currentUserId = String(user.id);
    const userIsAdmin = isAdmin(user);
    // Admin peut créer une adresse pour un autre user via ?userId=...
    const userId = userIsAdmin && targetUserId ? targetUserId : currentUserId;
    if (targetUserId && !userIsAdmin) {
      throw new ForbiddenException('Seuls les administrateurs peuvent créer une adresse pour un autre utilisateur');
    }
    this.logger.info('Creating address', { placeId: dto.placeId, userId, forAnotherUser: !!targetUserId });

    return await this.addressService.createAddress(dto, userId);
  }

  @Get()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Récupérer les adresses avec filtres optionnels' })
  @ApiQuery({ name: 'userId', required: false, description: 'Filtrer par ID utilisateur (admin uniquement - les utilisateurs ne peuvent voir que leurs propres adresses)' })
  @ApiQuery({ name: 'isDefault', required: false, description: 'Filtrer les adresses par défaut (true/false)', type: Boolean })
  @ApiQuery({ name: 'city', required: false, description: 'Filtrer par ville' })
  @ApiResponse({
    status: 200,
    description: 'Adresses récupérées avec succès',
    type: [Object]
  })
  @ApiResponse({ status: 403, description: 'Interdit - Vous ne pouvez accéder qu\'à vos propres adresses' })
  async getAddresses(
    @CurrentUser() user: AuthPayload,
    @Query('userId') userId?: string,
    @Query('isDefault') isDefault?: string,
    @Query('city') city?: string
  ): Promise<Address[]> {
    const currentUserId = String(user.id);
    const userIsAdmin = isAdmin(user);

    // Non-admin users can only see their own addresses
    if (!userIsAdmin) {
      if (userId && userId !== currentUserId) {
        throw new ForbiddenException('Vous ne pouvez consulter que vos propres adresses');
      }
      // Force userId to current user's ID for non-admins
      userId = currentUserId;
    }

    // If userId not provided and user is admin, don't filter by userId (show all)
    const filters: {
      userId?: string;
      isDefault?: boolean;
      city?: string;
    } = {};

    if (userId) {
      filters.userId = userId;
    }

    if (isDefault !== undefined) {
      filters.isDefault = isDefault === 'true';
    }

    if (city) {
      filters.city = city;
    }

    this.logger.debug('Finding addresses', { filters, userIsAdmin, currentUserId });

    return await this.addressService.findAddresses(filters);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Mettre à jour une adresse' })
  @ApiParam({ name: 'id', description: 'ID de l\'adresse' })
  @ApiResponse({
    status: 200,
    description: 'Adresse mise à jour avec succès',
    type: Object
  })
  @ApiResponse({ status: 404, description: 'Adresse non trouvée' })
  @ApiResponse({ status: 400, description: 'Données de mise à jour invalides' })
  @ApiResponse({ status: 403, description: 'Interdit - Vous ne pouvez modifier que vos propres adresses' })
  async updateAddress(
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
    @CurrentUser() user: AuthPayload
  ): Promise<Address> {
    const userId = String(user.id);
    const userIsAdmin = isAdmin(user);
    this.logger.info('Updating address', { addressId: id, userId, userIsAdmin });

    return await this.addressService.updateAddress(id, dto, userId, userIsAdmin);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Supprimer une adresse' })
  @ApiParam({ name: 'id', description: 'ID de l\'adresse' })
  @ApiResponse({
    status: 200,
    description: 'Adresse supprimée avec succès'
  })
  @ApiResponse({ status: 404, description: 'Adresse non trouvée' })
  @ApiResponse({ status: 403, description: 'Interdit - Vous ne pouvez supprimer que vos propres adresses' })
  async deleteAddress(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload
  ): Promise<{ message: string }> {
    const userId = String(user.id);
    const userIsAdmin = isAdmin(user);
    this.logger.info('Deleting address', { addressId: id, userId, userIsAdmin });

    await this.addressService.deleteAddress(id, userId, userIsAdmin);
    return { message: 'Adresse supprimée avec succès' };
  }
}
