import { CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { HealthController } from './health.controller';

const digest = (value: string): Buffer => createHash('sha256').update(value, 'utf8').digest();

/** Optional shared-token gate for isolated, manually approved private rehearsals.
 * Not a user identity system, public authentication scheme or tenant isolation.
 */
export class PrivateDemoGuard implements CanActivate {
  private readonly expected?: Buffer;

  constructor(mode: string | undefined, token: string | undefined) {
    if (mode === undefined || mode === 'off') {
      if (token !== undefined) throw new Error('Demo token configured without demo mode');
      return;
    }
    if (mode !== 'token' || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))
      throw new Error('Invalid private demo configuration');
    this.expected = digest(token);
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.expected) return true;
    // Allow only the actual health handler, not a caller-controlled URL prefix.
    if (context.getClass() === HealthController &&
        context.getHandler() === HealthController.prototype.check) return true;
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: unknown } }>();
    const authorization = request.headers.authorization;
    if (typeof authorization !== 'string' || !/^Bearer [a-f0-9]{64}$/.test(authorization) ||
        !timingSafeEqual(digest(authorization.slice(7)), this.expected))
      throw new UnauthorizedException('Private demonstration access required');
    return true;
  }
}
