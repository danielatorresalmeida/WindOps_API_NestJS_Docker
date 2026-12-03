import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PrivateDemoGuard } from './private-demo.guard';
import { HealthController } from './health.controller';
import { TurbinesController } from './turbines/turbines.controller';

const token = 'a'.repeat(64);
function context(authorization?: unknown, health = false): ExecutionContext {
  return {
    getClass: () => health ? HealthController : TurbinesController,
    getHandler: () => health ? HealthController.prototype.check : TurbinesController.prototype.list,
    switchToHttp: () => ({ getRequest: () => ({ headers: { authorization } }) }),
  } as unknown as ExecutionContext;
}

describe('PrivateDemoGuard', () => {
  it('preserves the default academic local mode', () => {
    expect(new PrivateDemoGuard(undefined, undefined).canActivate(context())).toBe(true);
    expect(new PrivateDemoGuard('off', undefined).canActivate(context())).toBe(true);
  });
  it('fails closed on missing, invalid or unexpected token configuration', () => {
    for (const [mode, key] of [['token', undefined], ['token', 'short'], ['invalid', token],
      ['off', token], [undefined, token]]) {
      expect(() => new PrivateDemoGuard(mode, key)).toThrow();
    }
  });
  it('only exempts the health handler from the private token requirement', () => {
    const guard = new PrivateDemoGuard('token', token);
    expect(guard.canActivate(context(undefined, true))).toBe(true);
    for (const invalid of [undefined, token, 'Bearer ' + 'b'.repeat(64), ['Bearer ' + token], 'Bearer ' + token + ' '])
      expect(() => guard.canActivate(context(invalid))).toThrow(UnauthorizedException);
    expect(guard.canActivate(context('Bearer ' + token))).toBe(true);
  });
});
