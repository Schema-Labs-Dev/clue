import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private static readonly logger = new Logger('PrismaService');

  constructor() {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        'DATABASE_URL environment variable is not set. ' +
        'Set it in Railway → service → Variables to your Supabase connection string.'
      );
    }
    // Log the host being used (mask password)
    try {
      const masked = url.replace(/:([^:@]+)@/, ':***@');
      PrismaService.logger.log(`Connecting to database: ${masked}`);
    } catch { /* ignore */ }

    const adapter = new PrismaPg(url);
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
