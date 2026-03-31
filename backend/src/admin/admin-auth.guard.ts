import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing admin token');
    }

    // Token format: base64(userId:hash)
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      const [userId] = decoded.split(':');

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user || user.role !== 'ADMIN') {
        throw new UnauthorizedException('Not an admin');
      }

      request.adminUser = user;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid admin token');
    }
  }

  private extractToken(request: any): string | null {
    const auth = request.headers.authorization;
    if (!auth?.startsWith('Bearer ')) return null;
    return auth.slice(7).trim();
  }

  /** Generate a simple admin token for a user */
  static generateToken(userId: string, password: string): string {
    const hash = crypto.createHash('sha256').update(password).digest('hex').slice(0, 16);
    return Buffer.from(`${userId}:${hash}`).toString('base64');
  }
}
