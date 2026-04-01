import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public, Roles } from '@lebonplan/shared-auth';
import {
  CreatePricingRevisionDto,
  FindAgencyRoutePricingsDto,
  InitializeDefaultPricingDto,
  InitializeDefaultPricingResponseDto,
  PricingResolveManyDto,
  PricingResolveManyResponseDto,
  PricingRevisionDetailDto,
  PricingRevisionPickerDto,
  PricingScopeQueryDto,
  ResetPricingScopeDto,
  ResetPricingScopeResponseDto,
  UpdatePricingRevisionDto,
} from '../application/dto/pricing-version.dto';
import { PricingVersionService } from '../application/services/pricing-version.service';

@ApiTags('Pricing')
@ApiBearerAuth('access-token')
@Controller('pricing')
export class PricingController {
  constructor(private readonly pricingVersionService: PricingVersionService) {}

  @Get('active')
  @Public()
  @ApiOperation({ summary: 'Resolve the currently published pricing revision for a family and scope' })
  @ApiQuery({ name: 'family', required: true })
  @ApiQuery({ name: 'scopeType', required: true })
  @ApiQuery({ name: 'scopeId', required: false })
  @ApiResponse({ status: 200, type: PricingRevisionDetailDto })
  async getActive(@Query() query: PricingScopeQueryDto, @Req() req: any): Promise<PricingRevisionDetailDto> {
    return this.pricingVersionService.getPublished(query, this.isAdmin(req.user?.roles));
  }

  @Post('resolve')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Resolve several pricing queries in one request without hidden fallback. Consumers remain owner of fallback policy.',
  })
  @ApiBody({ type: PricingResolveManyDto })
  @ApiResponse({ status: 200, type: PricingResolveManyResponseDto })
  async resolveMany(
    @Body() body: PricingResolveManyDto,
    @Req() req: any,
  ): Promise<PricingResolveManyResponseDto> {
    return this.pricingVersionService.resolveMany(body, this.isAdmin(req.user?.roles));
  }

  @Post('agency-route/search')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resolve published agency route pricings for a candidate agency subset' })
  @ApiBody({ type: FindAgencyRoutePricingsDto })
  @ApiResponse({ status: 200, type: [PricingRevisionDetailDto] })
  async findAgencyRoutePricings(
    @Body() body: FindAgencyRoutePricingsDto,
    @Req() req: any,
  ): Promise<PricingRevisionDetailDto[]> {
    return this.pricingVersionService.findPublishedAgencyRoutePricings(
      body,
      this.isAdmin(req.user?.roles),
    );
  }

  @Get('revisions')
  @Roles('admin', 'agency_owner')
  @ApiOperation({ summary: 'List available pricing revisions for a family and scope' })
  @ApiQuery({ name: 'family', required: true })
  @ApiQuery({ name: 'scopeType', required: true })
  @ApiQuery({ name: 'scopeId', required: false })
  @ApiResponse({ status: 200, type: PricingRevisionPickerDto })
  async getRevisions(
    @Query() query: PricingScopeQueryDto,
    @Req() req: any,
  ): Promise<PricingRevisionPickerDto> {
    return this.pricingVersionService.getRevisionPicker(query, this.isAdmin(req.user?.roles));
  }

  @Get('revisions/:id')
  @Public()
  @ApiOperation({ summary: 'Get a pricing revision by id' })
  @ApiResponse({ status: 200, type: PricingRevisionDetailDto })
  async getRevisionById(
    @Param('id') id: string,
    @Req() req: any,
  ): Promise<PricingRevisionDetailDto> {
    return this.pricingVersionService.getRevisionById(id, this.isAdmin(req.user?.roles));
  }

  @Post('revisions')
  @Roles('admin', 'agency_owner')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a draft pricing revision' })
  @ApiBody({ type: CreatePricingRevisionDto })
  @ApiResponse({ status: 201, type: PricingRevisionDetailDto })
  async createRevision(
    @Body() body: CreatePricingRevisionDto,
    @Req() req: any,
  ): Promise<PricingRevisionDetailDto> {
    return this.pricingVersionService.createDraft(
      body,
      this.getActor(req.user),
      this.isAdmin(req.user?.roles),
    );
  }

  @Post('revisions/reset-scope')
  @Roles('admin', 'agency_owner')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete every pricing revision for a family and scope' })
  @ApiBody({ type: ResetPricingScopeDto })
  @ApiResponse({ status: 200, type: ResetPricingScopeResponseDto })
  async resetRevisionScope(
    @Body() body: ResetPricingScopeDto,
    @Req() req: any,
  ): Promise<ResetPricingScopeResponseDto> {
    return this.pricingVersionService.resetScope(body, this.isAdmin(req.user?.roles));
  }

  @Patch('revisions/:id')
  @Roles('admin', 'agency_owner')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a draft pricing revision' })
  @ApiBody({ type: UpdatePricingRevisionDto })
  @ApiResponse({ status: 200, type: PricingRevisionDetailDto })
  async updateRevision(
    @Param('id') id: string,
    @Body() body: UpdatePricingRevisionDto,
    @Req() req: any,
  ): Promise<PricingRevisionDetailDto> {
    return this.pricingVersionService.updateDraft(
      id,
      body,
      this.getActor(req.user),
      this.isAdmin(req.user?.roles),
    );
  }

  @Post('revisions/:id/publish')
  @Roles('admin', 'agency_owner')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a draft or archived revision and archive the previous published one' })
  @ApiResponse({ status: 200, type: PricingRevisionDetailDto })
  async publishRevision(
    @Param('id') id: string,
    @Req() req: any,
  ): Promise<PricingRevisionDetailDto> {
    return this.pricingVersionService.publish(
      id,
      this.getActor(req.user),
      this.isAdmin(req.user?.roles),
    );
  }

  @Post('revisions/:id/archive')
  @Roles('admin', 'agency_owner')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive a draft or archived revision' })
  @ApiResponse({ status: 200, type: PricingRevisionDetailDto })
  async archiveRevision(
    @Param('id') id: string,
    @Req() req: any,
  ): Promise<PricingRevisionDetailDto> {
    return this.pricingVersionService.archive(
      id,
      this.getActor(req.user),
      this.isAdmin(req.user?.roles),
    );
  }

  @Post('admin/initialize-defaults')
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize or reset globally published default pricing revisions' })
  @ApiBody({ type: InitializeDefaultPricingDto, required: false })
  @ApiResponse({ status: 200, type: InitializeDefaultPricingResponseDto })
  async initializeDefaults(
    @Query('erase') eraseQuery: string | undefined,
    @Body() body: InitializeDefaultPricingDto | undefined,
    @Req() req: any,
  ): Promise<InitializeDefaultPricingResponseDto> {
    const erase = eraseQuery === 'true' || body?.erase === true;
    return this.pricingVersionService.initializeDefaults(erase, this.getActor(req.user));
  }

  private getActor(user: { email?: string; username?: string; id?: string } | undefined): string {
    return user?.email ?? user?.username ?? String(user?.id ?? 'unknown');
  }

  private isAdmin(roles: unknown): boolean {
    return Array.isArray(roles) && roles.includes('admin');
  }
}

