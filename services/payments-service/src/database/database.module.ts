import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { drizzleProvider } from './drizzle.provider';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [...drizzleProvider],
  exports: [...drizzleProvider],
})
export class DatabaseModule {}