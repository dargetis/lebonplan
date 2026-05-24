import { Controller, Get, Post, Body, Param, Query, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Public, Roles } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from '../services/config-hierarchy.service';

@ApiTags('Settings')
@ApiBearerAuth('access-token')
@Controller('settings')
@Roles('admin')
export class SettingsController {
  constructor(
    private readonly configService: ConfigHierarchyService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @ApiOperation({ summary: 'Get all settings' })
  @ApiResponse({ status: 200, description: 'All settings retrieved' })
  async getAllSettings() {
    const pricing = await this.configService.getByCategory('pricing');
    const google = await this.configService.getByCategory('google');
    const distance = await this.configService.getByCategory('distance');
    const general = await this.configService.getByCategory('general');
    const fulfillment = await this.configService.getByCategory('fulfillment');

    // Inclure les clés utilisées via configHierarchyService même si elles ne sont pas en DB
    const additionalGoogle = await this.getAdditionalGoogleConfig();

    return {
      pricing,
      google: { ...google, ...additionalGoogle },
      distance,
      general,
      fulfillment,
      timestamp: new Date(),
    };
  }

  @Get('public/fulfillment')
  @Public()
  @ApiOperation({ summary: 'Get public fulfillment settings' })
  @ApiResponse({ status: 200, description: 'Public fulfillment settings retrieved' })
  async getPublicFulfillmentSettings() {
    const manualEnabled = await this.configService.get<boolean>(
      'FULFILLMENT_MANUAL_ENABLED',
      true,
    );
    const logisticsEnabled = await this.configService.get<boolean>(
      'FULFILLMENT_LOGISTICS_ENABLED',
      false,
    );
    const defaultModeRaw = await this.configService.get<string>(
      'FULFILLMENT_DEFAULT_MODE',
      'MANUAL',
    );
    const defaultMode =
      String(defaultModeRaw).toUpperCase() === 'LOGISTICS'
        ? 'LOGISTICS'
        : 'MANUAL';

    return {
      manualEnabled: Boolean(manualEnabled),
      logisticsEnabled: Boolean(logisticsEnabled),
      defaultMode,
    };
  }

  /**
   * Récupère les configurations Google Maps supplémentaires même si elles ne sont pas en DB
   */
  private async getAdditionalGoogleConfig(): Promise<Record<string, any>> {
    const googleKeys = ['GOOGLE_MAPS_API_KEY'];
    const result: Record<string, any> = {};

    // Récupérer chaque clé via configHierarchyService (DB → ENV → undefined)
    for (const key of googleKeys) {
      const value = await this.configService.get(key);
      if (value !== undefined) {
        result[key] = value;
      }
    }

    return result;
  }

  @Get('pricing')
  @ApiOperation({ summary: 'Get pricing settings' })
  @ApiResponse({ status: 200, description: 'Pricing settings retrieved' })
  async getPricingSettings() {
    return await this.configService.getByCategory('pricing');
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get setting by key' })
  @ApiResponse({ status: 200, description: 'Setting retrieved' })
  async getSetting(@Param('key') key: string) {
    const value = await this.configService.get(key);
    return { key, value };
  }

  @Post('initialize-defaults')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize default settings' })
  @ApiQuery({
    name: 'erase',
    required: false,
    type: Boolean,
    description: 'Force erase existing settings and reinitialize',
    example: false
  })
  @ApiResponse({ status: 200, description: 'Default settings initialized' })
  @ApiResponse({ status: 400, description: 'Settings already exist - use ?erase=true to force reinitialize' })
  async initializeDefaults(@Query('erase') erase?: boolean) {
    try {
      await this.configService.initializeDefaults(erase === true);

      return {
        message: erase ? 'Settings erased and reinitialized successfully' : 'Default settings initialized successfully',
        timestamp: new Date()
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('Settings already exist')) {
        throw new BadRequestException({
          message: error.message,
          statusCode: 400,
          error: 'Bad Request'
        });
      }
      // Re-throw other errors as-is
      throw error;
    }
  }

  @Post(':key')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update setting value' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        value: { type: 'string' },
        category: { type: 'string', default: 'general' },
        description: { type: 'string' }
      },
      required: ['value']
    }
  })
  @ApiResponse({ status: 200, description: 'Setting updated' })
  async updateSetting(
    @Param('key') key: string,
    @Body() body: { value: string; category?: string; description?: string }
  ) {
    if (!body || !body.value) {
      throw new Error('Request body and value are required');
    }

    await this.configService.set(
      key,
      body.value,
      body.category || 'general',
      body.description
    );

    this.logger.info(`Setting updated: ${key} = ${body.value}`, { key, value: body.value });

    return {
      message: 'Setting updated successfully',
      key,
      value: body.value
    };
  }
}
