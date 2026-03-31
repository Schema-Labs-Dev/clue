import { Module } from '@nestjs/common';
import { AppAuthGuard } from '../common/guards/app-auth.guard';
import { SyncGuard } from '../common/guards/sync.guard';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, SyncGuard, AppAuthGuard],
})
export class AuthModule {}
