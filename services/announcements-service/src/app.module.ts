import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SharedModule } from './common/shared.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { CategoriesModule } from './categories/categories.module';
import { AttributesModule } from './attributes/attributes.module';
import { ElasticsearchModule } from './common/elasticsearch/elasticsearch.module';
import { MinioModule } from './common/minio/minio.module';
import { PromotionsModule } from './announcements/promotions/promotions.module';
import { OptionalDverifyMiddleware } from './common/middleware/optional-dverify.middleware';

@Module({
  imports: [
    SharedModule,
    AnnouncementsModule,
    CategoriesModule,
    AttributesModule,
    ElasticsearchModule,
    MinioModule,
    PromotionsModule,
    ScheduleModule.forRoot(),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OptionalDverifyMiddleware).forRoutes('announcements');
  }
}
