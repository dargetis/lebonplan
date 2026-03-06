import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from '@lebonplan/shared-auth';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('/health')
  @Public()
  serviceCheck() {
    return { status: 'ok' };
  }
}
