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

    return {
      payments,
      webhooks,
      general,
      service_status,
      timestamp: new Date(),
    };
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