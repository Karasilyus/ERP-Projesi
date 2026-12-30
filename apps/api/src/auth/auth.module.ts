import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import {
  AccessTokenGuard,
  PermissionGuard,
  TenantGuard,
} from './auth.guards.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    TokenService,
    AccessTokenGuard,
    TenantGuard,
    PermissionGuard,
  ],
  exports: [
    AuthService,
    TokenService,
    AccessTokenGuard,
    TenantGuard,
    PermissionGuard,
  ],
})
export class AuthModule {}
