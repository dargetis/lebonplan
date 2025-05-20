import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConsulModule } from './common/consul/consul.module';
import { KafkaModule } from './common/kafka/kafka.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { CategoriesModule } from './categories/categories.module';
import { AttributesModule } from './attributes/attributes.module';
import { ElasticsearchModule } from './common/elasticsearch/elasticsearch.module';
import { MinioModule } from './common/minio/minio.module';

@Module({
  imports: [
    AnnouncementsModule,
    CategoriesModule,
    AttributesModule,
    //ConsulModule,
    KafkaModule,
    ElasticsearchModule,
    MinioModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
