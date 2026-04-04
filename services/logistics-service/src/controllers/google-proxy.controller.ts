import { All, Body, Controller, Param, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeController } from '@nestjs/swagger';
import { HttpMethod } from '@lebonplan/shared-http';
import { GoogleProxyService } from '../services/google-proxy.service';

@ApiExcludeController()
@ApiBearerAuth('access-token')
@Controller('google')
export class GoogleProxyController {
  constructor(private readonly googleProxyService: GoogleProxyService) {}

  @All('places/*path')
  async proxyPlaces(
    @Param('path') path: string | string[],
    @Req() req: any,
    @Res({ passthrough: true }) res: any,
    @Body() body?: unknown,
    @Query() query?: Record<string, unknown>,
  ): Promise<unknown> {
    const response = await this.googleProxyService.forwardRequest({
      service: 'places',
      path: this.joinWildcardPath(path),
      method: this.normalizeMethod(req.method),
      body,
      query,
      headers: req.headers,
    });

    res.status(200);
    return response;
  }

  @All('maps/*path')
  async proxyMaps(
    @Param('path') path: string | string[],
    @Req() req: any,
    @Res({ passthrough: true }) res: any,
    @Body() body?: unknown,
    @Query() query?: Record<string, unknown>,
  ): Promise<unknown> {
    const response = await this.googleProxyService.forwardRequest({
      service: 'maps',
      path: this.joinWildcardPath(path),
      method: this.normalizeMethod(req.method),
      body,
      query,
      headers: req.headers,
    });

    res.status(200);
    return response;
  }

  private joinWildcardPath(path: string | string[]): string {
    return Array.isArray(path) ? path.join('/') : path;
  }

  private normalizeMethod(method: string): HttpMethod {
    switch (method.toUpperCase()) {
      case 'GET':
      case 'POST':
      case 'PATCH':
      case 'PUT':
      case 'DELETE':
        return method.toUpperCase() as HttpMethod;
      default:
        return 'GET';
    }
  }
}
