import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
  Get,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService, type AuthUser } from './auth.service.js';
import { CurrentUser } from './auth.decorators.js';
import { readCookie } from './auth-request.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  TokenService,
  type IssuedTokens,
} from './token.service.js';
import { AccessTokenGuard } from './auth.guards.js';

const COOKIE_PATH = '/api/v1';

function cookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: COOKIE_PATH,
  };
}

function setTokens(response: Response, tokens: IssuedTokens): void {
  const secure = process.env.NODE_ENV === 'production';
  response.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...cookieOptions(secure),
    expires: tokens.accessExpiresAt,
  });
  response.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...cookieOptions(secure),
    expires: tokens.refreshExpiresAt,
  });
}

function clearTokens(response: Response): void {
  const secure = process.env.NODE_ENV === 'production';
  response.clearCookie(ACCESS_COOKIE, cookieOptions(secure));
  response.clearCookie(REFRESH_COOKIE, cookieOptions(secure));
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
  ) {}

  @Post('register')
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(body);
    setTokens(response, result.tokens);
    return result.user;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = readRefreshCookie(request);
    if (!token) {
      clearTokens(response);
      throw new UnauthorizedException('Refresh token gerekli.');
    }
    let tokens: IssuedTokens;
    try {
      tokens = await this.tokens.refresh(token);
    } catch (error) {
      clearTokens(response);
      throw error;
    }
    setTokens(response, tokens);
    return { status: 'ok' };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = readRefreshCookie(request);
    try {
      if (token) await this.tokens.revokeRefresh(token);
    } finally {
      clearTokens(response);
    }
  }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  me(@CurrentUser() user: AuthUser | undefined) {
    return user;
  }
}

function readRefreshCookie(request: Request): string | undefined {
  return readCookie(request, REFRESH_COOKIE);
}
