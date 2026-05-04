import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SharedModule } from './common/shared.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { CategoriesModule } from './categories/categories.module';
import { AttributesModule } from './attributes/attributes.module';
import { ElasticsearchModule } from './common/elasticsearch/elasticsearch.module';
import { PromotionsModule } from './announcements/promotions/promotions.module';
import { HomepageModule } from './homepage/homepage.module';
import { OptionalAuthMiddleware } from '@lebonplan/shared-auth';

@Module({
  imports: [
    SharedModule,
    AnnouncementsModule,
    CategoriesModule,
    AttributesModule,
    ElasticsearchModule,
    PromotionsModule,
    HomepageModule,
    ScheduleModule.forRoot(),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OptionalAuthMiddleware).forRoutes('announcements');
  }
}
