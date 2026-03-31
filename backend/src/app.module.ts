import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrivyModule } from './privy/privy.module';
import { UsersModule } from './users/users.module';
import { ChainModule } from './chain/chain.module';
import { KycModule } from './kyc/kyc.module';
import { AssetsModule } from './assets/assets.module';
import { StorageModule } from './storage/storage.module';
import { EventsModule } from './events/events.module';
import { ListingsModule } from './listings/listings.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    PrismaModule,
    PrivyModule,
    UsersModule,
    AuthModule,
    HealthModule,
    ChainModule,
    StorageModule,
    KycModule,
    EventsModule,
    AssetsModule,
    ListingsModule,
    PortfolioModule,
    AdminModule,
  ],
})
export class AppModule {}
