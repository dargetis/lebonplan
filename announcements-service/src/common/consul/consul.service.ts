import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Consul from 'consul';
import { execSync } from 'child_process';

@Injectable()
export class ConsulService implements OnModuleInit, OnModuleDestroy {
    private readonly consul: Consul;
    private readonly logger = new Logger(ConsulService.name);
    private readonly consulServiceHost: string;
    private readonly serviceId: string;
    private readonly port: number;

    constructor() {
        this.consul = new Consul();
        this.consulServiceHost = process.env.CONSUL_SERVICE_HOST || 'localhost';
        this.port = Number(process.env.PORT) || 3001;
        const containerIp = this.getContainerIp();
        this.serviceId = `announcements-service-${containerIp}-${this.port}`;
    }

    /**
     * 🔥 Exécute l'enregistrement Consul en tâche de fond (non-bloquant)
     */
    async onModuleInit() {
        this.logger.log('🚀 Démarrage de l’enregistrement Consul en arrière-plan...');

        // Lancer l'enregistrement sans bloquer le démarrage
        this.registerServiceInBackground();
    }

    /**
     * 🏃 Exécute l’enregistrement Consul en parallèle
     */
    private async registerServiceInBackground() {
        let retries = 20;
        const delay = 3000;
        const healthUrl = `http://${this.consulServiceHost}:${this.port}/health`;

        for (let i = 1; i <= retries; i++) {
            try {
                const response = await fetch(healthUrl);
                if (response.ok) {
                    this.logger.log(`✅ Service accessible, enregistrement dans Consul...`);

                    // await this.consul.agent.service.deregister(this.serviceId);

                    await this.consul.agent.service.register({
                        name: 'announcements-service',
                        id: this.serviceId,
                        address: this.consulServiceHost,
                        port: this.port,
                        check: {
                            name: `users-service-health-check-${this.serviceId}`,
                            http: healthUrl,
                            interval: '10s',
                            timeout: '5s',
                        },
                    });

                    this.logger.log(`✅ Service enregistré avec ID : ${this.serviceId}`);
                    this.logger.log(`🌍 Health Check URL : ${healthUrl}`);
                    return;
                }
            } catch (error) {
                await new Promise((resolve) => setTimeout(resolve, delay));
            }
        }

        this.logger.error(`🚨 Impossible d'enregistrer le service après ${retries} tentatives.`);
    }

    /**
     * 🔥 Supprime l'instance de Consul lorsque l'application se ferme
     */
    async onModuleDestroy() {
        try {
            await this.consul.agent.service.deregister(this.serviceId);
            this.logger.warn(`🗑️ Service supprimé de Consul : ${this.serviceId}`);
        } catch (error) {
            this.logger.error(`⚠️ Erreur lors de la suppression du service Consul : ${error.message}`);
        }
    }

    /**
     * 🔍 Récupère l'IP du conteneur ou utilise localhost
     */
    private getContainerIp(): string {
        try {
            return execSync("hostname -I | awk '{print $1}'").toString().trim();
        } catch (error) {
            this.logger.warn('⚠️ Impossible de récupérer l’IP du conteneur, utilisation de localhost');
            return 'localhost';
        }
    }
}
