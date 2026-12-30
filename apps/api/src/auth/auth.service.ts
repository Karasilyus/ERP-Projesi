import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { PasswordService } from './password.service.js';
import { TokenService, type IssuedTokens } from './token.service.js';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
  ) {}

  async register(input: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<AuthUser> {
    const email = input.email.trim().toLowerCase();
    const passwordHash = await this.passwords.hash(input.password);

    try {
      const user = await this.prisma.user.create({
        data: {
          fullName: input.fullName.trim(),
          email,
          passwordHash,
        },
        select: { id: true, email: true, fullName: true },
      });
      return user;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Bu e-posta adresi zaten kayıtlı.');
      }
      throw error;
    }
  }

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: AuthUser; tokens: IssuedTokens }> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
    });
    const validPassword = await this.passwords.verify(
      user?.passwordHash ?? null,
      input.password,
    );

    if (!user || user.status !== 'ACTIVE' || !validPassword) {
      throw new UnauthorizedException('E-posta veya parola hatalı.');
    }

    const authUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
    };
    const tokens = await this.tokens.createSession(authUser.id);
    return { user: authUser, tokens };
  }
}
