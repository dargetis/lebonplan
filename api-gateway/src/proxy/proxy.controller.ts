import { Controller, All, Req, Res, Logger, Param } from '@nestjs/common';
import { ConsulService } from '../consul/consul.service';
import { HttpService } from '@nestjs/axios';
import { Request, Response } from 'express';
import { AxiosResponse } from 'axios';

@Controller()
export class ProxyController {
  private logger = new Logger("API-GATEWAY");

  constructor(
    private readonly consulService: ConsulService,
    private readonly httpService: HttpService
  ) {}

  /**
   * 📡 Proxy générique pour `users-service`
   */
  @All('users-service/*path') 
  async proxyUsers(@Param('path') path: string, @Req() req: Request, @Res() res: Response) {
    const fullPath = req.url.replace('/users-service/', '');
    await this.forwardRequest('users-service', fullPath, req, res);
  }

  /**
   * 📡 Proxy générique pour `notifications-service`
   */
  @All('notifications-service/*path') 
  async proxyNotifications(@Param('path') path: string, @Req() req: Request, @Res() res: Response) {
    const fullPath = req.url.replace('/notifications-service/', '');
    await this.forwardRequest('notifications-service', fullPath, req, res);
  }

  /**
   * 🔄 Transfère la requête au bon service et affiche `data.message`
   */
  private async forwardRequest(serviceName: string, path: string, req: Request, res: Response) {
    const serviceUrl = await this.consulService.getServiceUrl(serviceName);
    if (!serviceUrl) {
      return res.status(502).json({ error: `Service ${serviceName} indisponible` });
    }

    const url = `${serviceUrl}/${path}`;
    this.logger.log(`🔄 Redirection : ${req.method} ${url}`);

    try {
      let response: AxiosResponse;
      
      switch (req.method) {
        case 'GET':
          response = await this.httpService.axiosRef.get(url, { params: req.query });
          break;
        case 'POST':
          response = await this.httpService.axiosRef.post(url, req.body);
          break;
        case 'PUT':
          response = await this.httpService.axiosRef.put(url, req.body);
          break;
        case 'DELETE':
          response = await this.httpService.axiosRef.delete(url);
          break;
        default:
          return res.status(405).json({ error: `Méthode ${req.method} non supportée` });
      }

      // ✅ Retourne seulement `data.message` si présent
      if (response.data?.message) {
        res.status(response.status).json({ message: response.data.message });
      } else {
        res.status(response.status).json(response.data);
      }

    } catch (error) {
      // ✅ Affiche `error.response.data.message` si disponible
      const errorMessage = error.response?.data?.message || 'Erreur de communication avec le microservice';
      res.status(error.response?.status || 500).json({ error: errorMessage });
    }
  }
}
