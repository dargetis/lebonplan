import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { CorrelationMiddleware } from '@lebonplan/shared-logging';
import { OptionalDverifyMiddleware, DverifyAuthGuard, RolesGuard } from '@lebonplan/shared-auth';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { SharedModule } from './modules/shared.module';
import { ControllersModule } from './controllers/controllers.module';
import { ServicesModule } from './application/services/services.module';
import { RepositoriesModule } from './repositories/repositories.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    SharedModule,
    DatabaseModule,
    RepositoriesModule,
    ServicesModule,
    ControllersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationMiddleware)
      .forRoutes('*');

    consumer
      .apply(OptionalDverifyMiddleware)
      .forRoutes('*');
  }
}
