import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Request } from 'express';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Request & { user?: { sub: string } }): Promise<string> {
    return req.user?.sub ?? req.ip ?? 'unknown';
  }
}
