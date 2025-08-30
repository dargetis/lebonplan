import { Controller, Get, Post, Body, Param, Logger, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { ConfigHierarchyService } from '../application/services/config-hierarchy.service';

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  private readonly logger = new Logger(SettingsController.name);

  constructor(
    private readonly configService: ConfigHierarchyService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all settings' })
  @ApiResponse({ status: 200, description: 'All settings retrieved' })
  async getAllSettings() {
    const payments = await this.configService.getByCategory('payments');
    const webhooks = await this.configService.getByCategory('webhooks');
    const general = await this.configService.getByCategory('general');

    return {
      payments,
      webhooks,
      general,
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
    await this.configService.set(
      key, 
      body.value, 
      body.category || 'general', 
      body.description
    );

    this.logger.log(`Setting updated: ${key} = ${body.value}`);
    
    return { 
      message: 'Setting updated successfully',
      key,
      value: body.value
    };
  }

  @Post('initialize-defaults')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize default settings' })
  @ApiResponse({ status: 200, description: 'Default settings initialized' })
  async initializeDefaults() {
    await this.configService.initializeDefaults();
    
    return { 
      message: 'Default settings initialized successfully',
      timestamp: new Date()
    };
  }
}