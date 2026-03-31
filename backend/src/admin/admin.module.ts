import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminAuthGuard } from './admin-auth.guard';
import { ChainModule } from '../chain/chain.module';
import { KycModule } from '../kyc/kyc.module';

@Module({
  imports: [ChainModule, KycModule],
  controllers: [AdminController],
  providers: [AdminService, AdminAuthGuard],
})
export class AdminModule {}
