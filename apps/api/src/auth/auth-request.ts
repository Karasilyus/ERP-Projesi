import type { Request } from 'express';
import type { AuthenticatedIdentity } from './token.service.js';

export interface TenantContext {
  companyId: string;
  roleId: string;
  permissions: string[];
}

export interface AuthRequest extends Request {
  auth?: AuthenticatedIdentity;
  tenant?: TenantContext;
}

export function readCookie(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return undefined;

  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=');
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
    return cookie.slice(separator + 1).trim();
  }
  return undefined;
}
