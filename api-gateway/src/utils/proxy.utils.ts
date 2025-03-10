import { Request, Response } from 'express';
import { Logger } from '@nestjs/common';
import { AxiosResponse } from 'axios';
import { HttpService } from '@nestjs/axios';
import { ConsulService } from '../consul/consul.service';

const logger = new Logger('ProxyUtils');

/**
 * 🔄 Redirige la requête HTTP vers le bon microservice enregistré dans Consul
 */
export async function forwardRequest(
    serviceName: string,
    path: string,
    req: Request,
    res: Response,
    httpService: HttpService,
    consulService: ConsulService
) {
    const serviceUrl = await consulService.getServiceUrl(serviceName);
    if (!serviceUrl) {
        logger.error(`❌ Service ${serviceName} non disponible`);
        return res.status(502).json({ error: `Service ${serviceName} indisponible` });
    }

    let targetUrl = `${serviceUrl}/${path}`;
    targetUrl = targetUrl.replace('//', '/');

    logger.log(`🔄 Proxying: ${req.method} ${targetUrl}`);

    try {
        const response: AxiosResponse = await httpService.axiosRef({
            method: req.method,
            url: targetUrl,
            headers: {
                ...req.headers,
                host: undefined, // ✅ Supprime l'host pour éviter les conflits
                'content-length': undefined, // ✅ Évite les erreurs `request aborted`
            },
            params: req.query,
            data: req.method !== 'GET' && req.method !== 'HEAD' ? req.body : undefined, // ✅ Évite d'envoyer un `body` avec GET
            timeout: 5000, // ✅ Ajoute un timeout pour éviter les requêtes bloquées
        });

        logger.log(`✅ Réponse reçue: ${response.status}`);
        res.status(response.status).json(response.data);
    } catch (error) {
        const errorMessage = error.response?.data?.message || 'Erreur API Gateway';
        logger.error(`❌ Erreur proxying: ${errorMessage}`);

        res.status(error.response?.status || 500).json({ error: errorMessage });
    }
}
