import { Controller, All, Req, Res, Logger, Param } from '@nestjs/common';
import { ConsulService } from '../consul/consul.service';
import { HttpService } from '@nestjs/axios';
import { Request, Response } from 'express';
import { forwardRequest } from '../utils/proxy.utils';

@Controller()
export class ProxyController {
  private logger = new Logger("API-GATEWAY");

  constructor(
    private readonly consulService: ConsulService,
    private readonly httpService: HttpService
  ) { }

  /**
   * 📡 Proxy générique pour `users-service`
   */
  @All('users-service/*path')
  async proxyUsers(@Param('path') path: string, @Req() req: Request, @Res() res: Response) {
    const fullPath = req.url.replace('/users-service/', '');
    await forwardRequest('users-service', fullPath, req, res, this.httpService, this.consulService);
  }

  /**
   * 📡 Proxy générique pour `notifications-service`
   */
  @All('notifications-service/*path')
  async proxyNotifications(@Param('path') path: string, @Req() req: Request, @Res() res: Response) {
    const fullPath = req.url.replace('/notifications-service/', '');
    await forwardRequest('notifications-service', fullPath, req, res, this.httpService, this.consulService);
  }

}
