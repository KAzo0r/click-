import { Body, Controller, Get, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import { z } from 'zod';
import { CredentialsService } from './credentials.service.js';
import type { User } from './users.repository.js';

const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(4096),
  name: z.string().min(1).max(100).optional(),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(4096),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

type RegisterDto = z.infer<typeof registerSchema>;
type LoginDto = z.infer<typeof loginSchema>;
type RefreshDto = z.infer<typeof refreshSchema>;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Post('register')
  async register(@Body({ schema: registerSchema }) body: RegisterDto) {
    const user = await this.credentials.register(body.email, body.password, body.name);
    const tokenPair = await this.tokens.issue(user.id, { method: 'password' });
    return { user, ...tokenPair };
  }

  @Public()
  @Post('signup')
  async signUp(@Body({ schema: registerSchema }) body: RegisterDto) {
    return this.register(body);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: LoginDto) {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const tokenPair = await this.tokens.issue(user.id, { method: 'password' });
    return { user, ...tokenPair };
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body({ schema: refreshSchema }) body: RefreshDto) {
    return this.tokens.refresh(body.refreshToken);
  }

  @Public()
  @Post('revoke')
  @HttpCode(204)
  async revoke(@Body({ schema: refreshSchema }) body: RefreshDto) {
    await this.tokens.revoke(body.refreshToken);
  }

  @Get('me')
  me(@CurrentUser() user: User) {
    return user;
  }
}

