import { Module, Global } from '@nestjs/common';
import { StorageService } from './storage.service';
import { ZeroGService } from './zerog.service';

@Global()
@Module({
  providers: [ZeroGService, StorageService],
  exports: [StorageService, ZeroGService],
})
export class StorageModule {}
