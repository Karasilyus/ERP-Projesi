import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

@Injectable()
export class PasswordService {
  private dummyHash?: Promise<string>;

  hash(password: string): Promise<string> {
    return argon2.hash(password, this.options());
  }

  async verify(hash: string | null, password: string): Promise<boolean> {
    const storedHash =
      hash ?? (await (this.dummyHash ??= this.hash(randomDummyPassword)));
    const matches = await argon2.verify(storedHash, password);
    return hash !== null && matches;
  }

  private options(): argon2.HashOptions {
    return {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    };
  }
}

const randomDummyPassword = 'unusable-dummy-password-for-timing-only';
