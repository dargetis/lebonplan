import { NestFactory } from '@nestjs/core';
import { PrismaClient } from '@prisma/client';
import { AppModule } from '../src/app.module';
import { ElasticsearchService } from '../src/common/elasticsearch/elasticsearch.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const prisma = app.get(PrismaClient);
  const elastic = app.get(ElasticsearchService);

  const announcements = await prisma.announcement.findMany({
    include: { category: true },
  });

  for (const announcement of announcements) {
    await elastic.indexAnnouncement(announcement);
    console.log(`Annonce ${announcement.id} indexée dans Elasticsearch.`);
  }

  await app.close();
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
