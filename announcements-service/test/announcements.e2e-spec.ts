import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  MongoDBContainer,
  StartedMongoDBContainer,
} from '@testcontainers/mongodb';
import { KafkaContainer, StartedKafkaContainer } from '@testcontainers/kafka';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Announcements E2E with MongoDB & Kafka Testcontainers', () => {
  let app: INestApplication;
  let mongoContainer: StartedMongoDBContainer;
  let kafkaContainer: StartedKafkaContainer;

  beforeAll(async () => {
    // Démarrer MongoDB via Testcontainers
    mongoContainer = await new MongoDBContainer().start();
    process.env.MONGODB_URI = `${mongoContainer.getConnectionString()}?directConnection=true`;

    // Démarrer Kafka via Testcontainers
    kafkaContainer = await new KafkaContainer().withExposedPorts(9093).start();
    process.env.KAFKA_BROKER = `${kafkaContainer.getHost()}:${kafkaContainer.getMappedPort(9093)}`;

    // Créer le module de test complet avec AppModule
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    // Fermer l'application et arrêter les conteneurs pour éviter les fuites de ressources
    await app.close();
    await mongoContainer.stop();
    await kafkaContainer.stop();
  });

  it('/announcements (GET) should return paginated announcements', async () => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    const response = await request(app.getHttpServer())
      .get('/announcements')
      .query({ keyword: 'test', page: 1, limit: 10 })
      .expect(200);

    expect(response.body).toHaveProperty('results');
    expect(response.body).toHaveProperty('total');
    expect(response.body).toHaveProperty('page');
    expect(response.body).toHaveProperty('limit');
    expect(response.body).toHaveProperty('totalPages');
    if (response.body.results.length > 0) {
      expect(response.body.results[0]).toHaveProperty('activePromotionTypes');
    }
  });

  // Ajoutez ici d'autres tests pour POST, GET by id, PATCH, DELETE, etc.
});
