import { Module } from '@nestjs/common';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { UsersModule } from '../users/users.module';
import { StorageModule } from '../storage/storage.module';
import { EventsModule } from '../events/events.module';
import { PortfolioModule } from '../portfolio/portfolio.module';

@Module({
  imports: [UsersModule, StorageModule, EventsModule, PortfolioModule],
  controllers: [AssetsController],
  providers: [AssetsService],
  exports: [AssetsService],
})
export class AssetsModule {}
