import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import bcrypt from 'bcryptjs';

import { PrismaService } from '@repo/db/nest';
import { EmailField, StringField } from '@repo/nest-common';
import type { LoginRequest, LoginResponse } from '@repo/types';

import { RateLimiter } from '../common/rate-limit';
import { AdminGuard, type AdminPayload } from './auth.guard';

/** Password attempts per client IP; stops guessing, not a forgetful admin. */
const loginLimiter = new RateLimiter(10, 15 * 60_000);

class LoginDto implements LoginRequest {
  @EmailField() email: string;
  @StringField({ minLength: 1, trim: false }) password: string;
}

@Controller('admin/auth')
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(
    @Req() req: { ip?: string },
    @Body() dto: LoginDto,
  ): Promise<LoginResponse> {
    if (!loginLimiter.hit(req.ip ?? 'unknown'))
      throw new HttpException(
        'Thử sai quá nhiều lần, đợi 15 phút rồi thử lại',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    const user = await this.prisma.adminUser.findUnique({
      where: { email: dto.email },
    });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Sai email hoặc mật khẩu');
    }
    const payload: AdminPayload = { sub: user.id, email: user.email };
    return {
      accessToken: await this.jwt.signAsync(payload),
      email: user.email,
    };
  }

  @Get('me')
  @UseGuards(AdminGuard)
  me(@Req() req: { admin: AdminPayload }): { id: string; email: string } {
    return { id: req.admin.sub, email: req.admin.email };
  }
}
