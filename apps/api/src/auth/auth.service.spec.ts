import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

describe('AuthService', () => {
  const prisma = {
    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
  };
  const passwords = new PasswordService();
  const tokens = { createSession: vi.fn() };
  const service = new AuthService(
    prisma as never,
    passwords,
    tokens as unknown as TokenService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes email and stores only an Argon2id password hash', async () => {
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: 'user-id',
      email: data.email,
      fullName: data.fullName,
    }));

    await expect(
      service.register({
        fullName: '  Ada Lovelace ',
        email: '  ADA@example.com ',
        password: 'a-long-test-password',
      }),
    ).resolves.toEqual({
      id: 'user-id',
      email: 'ada@example.com',
      fullName: 'Ada Lovelace',
    });

    const [{ data }] = prisma.user.create.mock.calls[0] as [
      { data: { email: string; fullName: string; passwordHash: string } },
    ];
    expect(data.email).toBe('ada@example.com');
    expect(data.fullName).toBe('Ada Lovelace');
    expect(data.passwordHash).not.toBe('a-long-test-password');
    await expect(
      passwords.verify(data.passwordHash, 'a-long-test-password'),
    ).resolves.toBe(true);
  });

  it('maps a unique-email violation to conflict', async () => {
    prisma.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('unique constraint', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      service.register({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects invalid credentials without issuing a session', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: ' ADA@example.com ', password: 'incorrect' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'ada@example.com' },
    });
    expect(tokens.createSession).not.toHaveBeenCalled();
  });
});
