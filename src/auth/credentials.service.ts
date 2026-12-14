import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { type User, UsersRepository } from './users.repository.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(email: string, password: string, name?: string): Promise<User> {
    const passwordHash = await this.passwordHasher.hash(password);
    return this.users.create(email, passwordHash, name);
  }

  /** Returns the user, or null when the email or password is wrong. */
  async verify(email: string, password: string): Promise<User | null> {
    const found = await this.users.findCredentials(email);
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) return null;

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }

    return found.user;
  }
}

