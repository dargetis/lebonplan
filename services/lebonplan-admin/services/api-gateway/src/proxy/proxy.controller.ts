// src/proxy/generic-proxy.controller.ts
import {
  All,
  Controller,
  Param,
  Req,
  Res,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { DiscoveryService } from '../discovery/discovery.service';
import { Request, Response } from 'express';
import { pipeline } from 'stream';
import { request as undiciRequest } from 'undici';

/**
 * Route d’entré: /<service-name>/**
 * Exemple: /users-service/docs → http://<ip>:3000/docs
 */
@Controller(':service')
export class GenericProxyController {
  constructor(private readonly discovery: DiscoveryService) {}

  @All('*')
  async proxy(
    @Param('service') service: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const base = await this.discovery.resolve(service);
      const path = req.originalUrl.replace(`/${service}`, '');
      const target = base + path;

      // Appel HTTP → stream
      const { statusCode, headers, body } = await undiciRequest(target, {
        method: req.method as any,
        headers: { ...req.headers, host: undefined }, // Host rewrite
        body: req,
      });

      res.status(statusCode);
      Object.entries(headers).forEach(([k, v]) => res.setHeader(k, String(v)));

      pipeline(body as any, res, (err) => err && console.error(err));
    } catch (err: any) {
      throw new HttpException(
        `Proxy error: ${err.message}`,
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}
