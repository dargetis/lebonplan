import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  MongoDBContainer,
  StartedMongoDBContainer,
} from '@testcontainers/mongodb';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Promotions E2E', () => {
  let app: INestApplication;
  let mongo: StartedMongoDBContainer;

  beforeAll(async () => {
    mongo = await new MongoDBContainer().start();
    process.env.MONGODB_URI = `${mongo.getConnectionString()}?directConnection=true`;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await mongo.stop();
  });

  it('should create and activate a promotion', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/announcements/1/promotions')
      .send({
        type: 'FEATURED',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000).toISOString(),
      })
      .expect(201);

    const promoId = createRes.body.id;

    await request(app.getHttpServer())
      .patch(`/promotions/${promoId}/activate`)
      .send({ status: 'ACTIVE' })
      .expect(200);
  });
});
