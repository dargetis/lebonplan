import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { KafkaModule } from './common/kafka/kafka.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { CategoriesModule } from './categories/categories.module';
import { AttributesModule } from './attributes/attributes.module';
import { ElasticsearchModule } from './common/elasticsearch/elasticsearch.module';
import { MinioModule } from './common/minio/minio.module';
import { PromotionsModule } from './announcements/promotions/promotions.module';

@Module({
  imports: [
    AnnouncementsModule,
    CategoriesModule,
    AttributesModule,
    KafkaModule,
    ElasticsearchModule,
    MinioModule,
    PromotionsModule,
    ScheduleModule.forRoot(),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
