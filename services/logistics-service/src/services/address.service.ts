import { Injectable, NotFoundException, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { AddressRepository } from '../repositories/address.repository';
import { GeocodingService } from './geocoding.service';
import { buildReadableAddress } from '../utils/address-formatter';
import { NewAddress, Address } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';
import { CreateAddressDto, UpdateAddressDto } from '../dto/address.dto';

@Injectable()
export class AddressService {
    constructor(
        private readonly addressRepo: AddressRepository,
        private readonly geocodingService: GeocodingService,
        private readonly logger: LoggerService
    ) { }

    /**
     * Creates a normalized address from a Google Place ID
     * Unifies address creation by calling Google Places API, extracting normalized data,
     * generating displayAddress and label if absent, and handling isDefault flag
     */
    async createAddress(dto: CreateAddressDto, userId: string): Promise<Address> {
        this.logger.info('Creating address', { placeId: dto.placeId, userId });

        // Get place details from Google Places API (sans location, on fait confiance au frontend)
        const placeDetails = await this.geocodingService.getPlaceDetails(dto.placeId);

        // Build display address if not provided
        const displayAddress = dto.displayAddress ||
            buildReadableAddress(placeDetails.addressComponents, placeDetails.formattedAddress);

        // Generate label if not provided
        const label = dto.label || await this.generateAutoLabel(userId, dto.isDefault || false);

        // If this is set as default, unset other default addresses for this user
        if (dto.isDefault) {
            await this.addressRepo.updateIsDefaultForUser(userId, false);
        }

        // Determine source: if accuracy is exactly 50, it's likely a manual search via Google Places
        // GPS typically has accuracy < 50m, manual searches via Google Places use 50m as default
        const source = dto.accuracy < 50 ? 'gps' : 'google_place';

        // Prepare address data
        const addressData: NewAddress = {
            userId,
            label,
            formattedAddress: placeDetails.formattedAddress,
            displayAddress,
            isCustomDisplayAddress: dto.isCustomDisplayAddress || false,
            // Utiliser les coordonnées du frontend (on fait confiance au frontend)
            latitude: dto.latitude.toString(),
            longitude: dto.longitude.toString(),
            city: placeDetails.city,
            country: placeDetails.country,
            district: placeDetails.district || null,
            googlePlaceId: dto.placeId,
            addressComponents: placeDetails.addressComponents,
            isDefault: dto.isDefault || false,
            accuracy: dto.accuracy,
            source: source
        };

        const newAddress = await this.addressRepo.create(addressData);

        this.logger.info('Address created successfully', {
            addressId: newAddress.id,
            userId,
            city: newAddress.city
        });

        return newAddress;
    }

    /**
     * Finds addresses according to filters
     */
    async findAddresses(filters: {
        userId?: string;
        isDefault?: boolean;
        city?: string;
    }): Promise<Address[]> {
        this.logger.debug('Finding addresses', filters);
        return await this.addressRepo.findMany(filters);
    }

    /**
     * Updates an address
     * If isDefault=true, unsets other default addresses for the user
     * @param isAdmin If true, allows updating any address; otherwise only own addresses
     */
    async updateAddress(id: string, dto: UpdateAddressDto, userId: string, isAdmin: boolean = false): Promise<Address> {
        this.logger.info('Updating address', { addressId: id, userId, isAdmin });

        // Check if address exists
        const existingAddress = await this.addressRepo.findById(id);
        if (!existingAddress) {
            throw new NotFoundException(`Address with ID ${id} not found`);
        }

        // Non-admin users can only update their own addresses
        if (!isAdmin && existingAddress.userId !== userId) {
            throw new BadRequestException('Vous ne pouvez modifier que vos propres adresses');
        }

        // If setting as default, unset other default addresses for this user
        if (dto.isDefault === true) {
            await this.addressRepo.updateIsDefaultForUser(userId, false);
        }

        // Prepare update data
        const updateData: Partial<Address> = {};

        if (dto.displayAddress !== undefined) {
            updateData.displayAddress = dto.displayAddress;
        }

        if (dto.isCustomDisplayAddress !== undefined) {
            updateData.isCustomDisplayAddress = dto.isCustomDisplayAddress;
        }

        if (dto.label !== undefined) {
            updateData.label = dto.label;
        }

        if (dto.isDefault !== undefined) {
            updateData.isDefault = dto.isDefault;
        }

        const updatedAddress = await this.addressRepo.update(id, updateData);

        if (!updatedAddress) {
            throw new HttpException(
                'Failed to update address',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }

        this.logger.info('Address updated successfully', {
            addressId: id,
            userId
        });

        return updatedAddress;
    }

    /**
     * Generates an automatic label for an address
     * Format: "Adresse 1", "Adresse 2", etc., or "Adresse par défaut" if isDefault
     */
    async generateAutoLabel(userId: string, isDefault: boolean): Promise<string> {
        if (isDefault) {
            return 'Adresse par défaut';
        }

        // Count existing addresses for this user
        const existingAddresses = await this.addressRepo.findByUserId(userId);
        const count = existingAddresses.length;

        // Generate label: "Adresse 1", "Adresse 2", etc.
        return `Adresse ${count + 1}`;
    }

    /**
     * Gets an address by ID
     */
    async getAddressById(id: string): Promise<Address> {
        const address = await this.addressRepo.findById(id);
        if (!address) {
            throw new NotFoundException(`Address with ID ${id} not found`);
        }
        return address;
    }

    /**
     * Deletes an address
     * @param isAdmin If true, allows deleting any address; otherwise only own addresses
     */
    async deleteAddress(id: string, userId: string, isAdmin: boolean = false): Promise<void> {
        this.logger.info('Deleting address', { addressId: id, userId, isAdmin });

        const address = await this.addressRepo.findById(id);
        if (!address) {
            throw new NotFoundException(`Address with ID ${id} not found`);
        }

        // Non-admin users can only delete their own addresses
        if (!isAdmin && address.userId !== userId) {
            throw new BadRequestException('Vous ne pouvez supprimer que vos propres adresses');
        }

        const deleted = await this.addressRepo.delete(id);
        if (!deleted) {
            throw new HttpException(
                'Failed to delete address',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }

        this.logger.info('Address deleted successfully', { addressId: id, userId });
    }
}

