import { Controller, Get, Post, Body, Param, Query, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from '../application/services/config-hierarchy.service';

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
    const payments = await this.configService.getByCategory('payments');
    const webhooks = await this.configService.getByCategory('webhooks');
    const general = await this.configService.getByCategory('general');
    const service_status = await this.configService.getByCategory('service_status');

    // Inclure les clés utilisées via configHierarchyService même si elles ne sont pas en DB
    const ynoteConfig = await this.getYNoteConfig();
    const otherConfig = await this.getOtherConfig();

    return {
      payments: { ...payments, ...ynoteConfig.payments },
      webhooks: { ...webhooks, ...ynoteConfig.webhooks, ...otherConfig.webhooks },
      general: { ...general, ...otherConfig.general },
      service_status,
      timestamp: new Date(),
    };
  }

  /**
   * Récupère les configurations Y-Note (Orange Money et MTN MoMo) même si elles ne sont pas en DB
   */
  private async getYNoteConfig(): Promise<{ payments: Record<string, any>; webhooks: Record<string, any> }> {
    const ynoteKeys = {
      payments: [
        'YNOTE_ORANGE_API_URL',
        'YNOTE_ORANGE_TOKEN_URL',
        'YNOTE_ORANGE_DIRECT_API_URL',
        'YNOTE_ORANGE_CUSTOMER_KEY',
        'YNOTE_ORANGE_CUSTOMER_SECRET',
        'YNOTE_ORANGE_DIRECT_X_AUTH_TOKEN',
        'YNOTE_ORANGE_DIRECT_CHANNEL_USER_MSISDN',
        'YNOTE_ORANGE_DIRECT_PIN',
        'YNOTE_ORANGE_CLIENT_ID',
        'YNOTE_ORANGE_CLIENT_SECRET',
        'YNOTE_MTN_API_URL',
        'YNOTE_MTN_TOKEN_URL',
        'YNOTE_MTN_CUSTOMER_KEY',
        'YNOTE_MTN_CUSTOMER_SECRET',
        'YNOTE_MTN_CLIENT_ID',
        'YNOTE_MTN_CLIENT_SECRET',
      ],
      webhooks: []
    };

    const result: { payments: Record<string, any>; webhooks: Record<string, any> } = {
      payments: {},
      webhooks: {}
    };

    // Récupérer chaque clé via configHierarchyService (DB → ENV → undefined)
    for (const key of ynoteKeys.payments) {
      const value = await this.configService.get(key);
      if (value !== undefined) {
        result.payments[key] = value;
      }
    }

    return result;
  }

  /**
   * Récupère les autres configurations utilisées même si elles ne sont pas en DB
   */
  private async getOtherConfig(): Promise<{ webhooks: Record<string, any>; general: Record<string, any> }> {
    const otherKeys = {
      webhooks: ['WEBHOOK_SECRET'],
      general: ['SERVICE_BASE_URL', 'SERVICE_URL_PREFIX']
    };

    const result: { webhooks: Record<string, any>; general: Record<string, any> } = {
      webhooks: {},
      general: {}
    };

    // Récupérer chaque clé via configHierarchyService (DB → ENV → undefined)
    for (const key of otherKeys.webhooks) {
      const value = await this.configService.get(key);
      if (value !== undefined) {
        result.webhooks[key] = value;
      }
    }

    for (const key of otherKeys.general) {
      const value = await this.configService.get(key);
      if (value !== undefined) {
        result.general[key] = value;
      }
    }

    return result;
  }

  @Get('payments')
  @ApiOperation({ summary: 'Get payment settings' })
  @ApiResponse({ status: 200, description: 'Payment settings retrieved' })
  async getPaymentSettings() {
    return await this.configService.getByCategory('payments');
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
