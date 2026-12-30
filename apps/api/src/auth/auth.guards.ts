import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isUUID } from 'class-validator';
import { TenantDatabase } from '../database/tenant-database.js';
import { REQUIRED_PERMISSIONS } from './auth.decorators.js';
import type { AuthRequest } from './auth-request.js';
import { readCookie } from './auth-request.js';
import { ACCESS_COOKIE, TokenService } from './token.service.js';
import type { PermissionCode } from './permissions.js';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const accessToken = readCookie(request, ACCESS_COOKIE);
    if (!accessToken) {
      throw new UnauthorizedException('Kimlik doğrulaması gereklidir.');
    }

    request.auth = await this.tokens.authenticate(accessToken);
    return true;
  }
}

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly database: TenantDatabase) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const identity = request.auth;
    const companyId = request.header('x-company-id');
    if (!identity) {
      throw new UnauthorizedException('Kimlik doğrulaması gereklidir.');
    }
    if (!companyId || !isUUID(companyId)) {
      throw new ForbiddenException('Geçerli X-Company-ID gereklidir.');
    }

    const membership = await this.database.runAsUser(
      identity.user.id,
      (transaction) =>
        transaction.membership.findFirst({
          where: {
            userId: identity.user.id,
            companyId,
            status: 'ACTIVE',
            company: { status: 'ACTIVE' },
          },
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: { select: { code: true } } },
                },
              },
            },
          },
        }),
    );
    if (!membership) {
      throw new ForbiddenException('Firma üyeliği etkin değil.');
    }

    request.tenant = {
      companyId,
      roleId: membership.roleId,
      permissions: membership.role.permissions.map(
        ({ permission }) => permission.code,
      ),
    };
    return true;
  }
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required =
      this.reflector.getAllAndOverride<PermissionCode[]>(REQUIRED_PERMISSIONS, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    if (required.length === 0) return true;

    const request = context.switchToHttp().getRequest<AuthRequest>();
    if (!request.tenant) {
      throw new ForbiddenException('Firma bağlamı doğrulanmadı.');
    }
    if (
      !required.every((permission) =>
        request.tenant?.permissions.includes(permission),
      )
    ) {
      throw new ForbiddenException('Bu işlem için yetkiniz yok.');
    }
    return true;
  }
}
