import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../database/prisma.service.js';

export const ACCESS_COOKIE = 'erp_access_token';
export const REFRESH_COOKIE = 'erp_refresh_token';
export const ACCESS_TOKEN_TTL_DEFAULT_SECONDS = 900;
export const REFRESH_TOKEN_TTL_DEFAULT_SECONDS = 2_592_000;

interface SessionTokenPayload {
  sub: string;
  sid: string;
  use: 'access' | 'refresh';
}

export interface IssuedTokens {
  accessToken: string;
  accessExpiresAt: Date;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface AuthenticatedIdentity {
  user: { id: string; email: string; fullName: string };
  sessionId: string;
}

function readPositiveInteger(
  config: ConfigService,
  key: string,
  defaultValue: number,
): number {
  const raw = config.get<string>(key);
  if (raw === undefined) return defaultValue;

  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${key} pozitif bir tam sayı olmalıdır.`);
  }
  return value;
}

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function hashesMatch(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, 'hex');
  const rightBuffer = Buffer.from(right, 'hex');
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

@Injectable()
export class TokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.accessSecret = this.requiredSecret('AUTH_ACCESS_TOKEN_SECRET');
    this.refreshSecret = this.requiredSecret('AUTH_REFRESH_TOKEN_SECRET');
    if (this.accessSecret === this.refreshSecret) {
      throw new Error('Access ve refresh secret değerleri farklı olmalıdır.');
    }
    this.accessTtlSeconds = readPositiveInteger(
      config,
      'AUTH_ACCESS_TOKEN_TTL_SECONDS',
      ACCESS_TOKEN_TTL_DEFAULT_SECONDS,
    );
    this.refreshTtlSeconds = readPositiveInteger(
      config,
      'AUTH_REFRESH_TOKEN_TTL_SECONDS',
      REFRESH_TOKEN_TTL_DEFAULT_SECONDS,
    );
  }

  private requiredSecret(key: string): string {
    const secret = this.config.get<string>(key);
    if (!secret || secret.length < 32) {
      throw new Error(`${key} en az 32 karakter olmalıdır.`);
    }
    return secret;
  }

  async createSession(userId: string): Promise<IssuedTokens> {
    const sessionId = randomUUID();
    const refreshExpiresAt = new Date(
      Date.now() + this.refreshTtlSeconds * 1000,
    );
    const refreshToken = await this.sign(
      userId,
      sessionId,
      'refresh',
      this.refreshSecret,
      this.refreshTtlSeconds,
    );

    await this.prisma.authSession.create({
      data: {
        id: sessionId,
        userId,
        refreshTokenHash: tokenHash(refreshToken),
        expiresAt: refreshExpiresAt,
      },
    });

    return {
      accessToken: await this.sign(
        userId,
        sessionId,
        'access',
        this.accessSecret,
        this.accessTtlSeconds,
      ),
      accessExpiresAt: new Date(Date.now() + this.accessTtlSeconds * 1000),
      refreshToken,
      refreshExpiresAt,
    };
  }

  async refresh(refreshToken: string): Promise<IssuedTokens> {
    const payload = await this.verify(
      refreshToken,
      this.refreshSecret,
      'refresh',
    );
    const now = new Date();
    const session = await this.prisma.authSession.findUnique({
      where: { id: payload.sid },
    });
    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt <= now
    ) {
      throw new UnauthorizedException('Oturum geçersiz veya süresi dolmuş.');
    }

    const currentHash = tokenHash(refreshToken);
    if (!hashesMatch(session.refreshTokenHash, currentHash)) {
      await this.prisma.authSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException('Refresh token daha önce kullanılmış.');
    }

    const remainingSeconds = Math.floor(
      (session.expiresAt.getTime() - now.getTime()) / 1000,
    );
    if (remainingSeconds <= 0) {
      throw new UnauthorizedException('Oturum süresi dolmuş.');
    }

    const replacementRefresh = await this.sign(
      session.userId,
      session.id,
      'refresh',
      this.refreshSecret,
      remainingSeconds,
    );
    const accessToken = await this.sign(
      session.userId,
      session.id,
      'access',
      this.accessSecret,
      this.accessTtlSeconds,
    );
    const rotation = await this.prisma.authSession.updateMany({
      where: {
        id: session.id,
        userId: session.userId,
        refreshTokenHash: currentHash,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: { refreshTokenHash: tokenHash(replacementRefresh) },
    });

    if (rotation.count !== 1) {
      throw new UnauthorizedException('Refresh token artık geçerli değil.');
    }

    return {
      accessToken,
      accessExpiresAt: new Date(Date.now() + this.accessTtlSeconds * 1000),
      refreshToken: replacementRefresh,
      refreshExpiresAt: session.expiresAt,
    };
  }

  async authenticate(accessToken: string): Promise<AuthenticatedIdentity> {
    const payload = await this.verify(accessToken, this.accessSecret, 'access');
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        user: {
          select: { id: true, email: true, fullName: true, status: true },
        },
      },
    });
    if (!session || session.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Oturum geçersiz veya kapatılmış.');
    }

    return {
      user: {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
      },
      sessionId: session.id,
    };
  }

  async revokeRefresh(refreshToken: string): Promise<void> {
    const payload = await this.verify(
      refreshToken,
      this.refreshSecret,
      'refresh',
    );
    await this.prisma.authSession.updateMany({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  private async sign(
    userId: string,
    sessionId: string,
    use: SessionTokenPayload['use'],
    secret: string,
    expiresIn: number,
  ): Promise<string> {
    return this.jwt.signAsync(
      { sid: sessionId, use },
      { secret, subject: userId, expiresIn, algorithm: 'HS256' },
    );
  }

  private async verify(
    token: string,
    secret: string,
    expectedUse: SessionTokenPayload['use'],
  ): Promise<SessionTokenPayload> {
    try {
      const payload = await this.jwt.verifyAsync<SessionTokenPayload>(token, {
        secret,
        algorithms: ['HS256'],
      });
      if (
        payload.use !== expectedUse ||
        typeof payload.sid !== 'string' ||
        typeof payload.sub !== 'string'
      ) {
        throw new UnauthorizedException('Token türü geçersiz.');
      }
      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Token geçersiz veya süresi dolmuş.');
    }
  }
}
