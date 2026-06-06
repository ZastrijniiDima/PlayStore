import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new BadRequestException('Email-ul este deja folosit');
    }

    await this.usersService.assertNicknameAvailable(dto.nickname);

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.usersService.create({
      email: dto.email,
      password: passwordHash,
      nickname: dto.nickname,
      role: Role.USER,
    });

    const tokens = await this.signTokens(user.id, user.email, user.role);
    return { user: this.sanitizeUser(user), tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Datele de autentificare nu sunt valide');
    }

    const isValid = await bcrypt.compare(dto.password, user.password);
    if (!isValid) {
      throw new UnauthorizedException('Datele de autentificare nu sunt valide');
    }

    const tokens = await this.signTokens(user.id, user.email, user.role);
    return { user: this.sanitizeUser(user), tokens };
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token lipsește');
    }

    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      const tokens = await this.signTokens(payload.sub, payload.email, payload.role);
      return { tokens };
    } catch {
      throw new UnauthorizedException('Refresh token invalid');
    }
  }

  private async signTokens(userId: string, email: string, role: Role) {
    const accessSecret = this.configService.get<string>('JWT_ACCESS_SECRET');
    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET');
    const accessTtl = (this.configService.get<string>('JWT_ACCESS_TTL') || '15m') as JwtSignOptions['expiresIn'];
    const refreshTtl = (this.configService.get<string>('JWT_REFRESH_TTL') || '7d') as JwtSignOptions['expiresIn'];

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync({ sub: userId, email, role }, { secret: accessSecret, expiresIn: accessTtl }),
      this.jwtService.signAsync({ sub: userId, email, role }, { secret: refreshSecret, expiresIn: refreshTtl }),
    ]);

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: {
    id: string;
    email: string;
    nickname: string;
    role: Role;
    createdAt: Date;
    updatedAt: Date;
    firstName: string;
    lastName: string;
    birthDate: Date | null;
    phone: string;
    avatarUrl?: string | null;
    bannerUrl?: string | null;
    profileDescription?: string | null;
    accountLevel: number;
    experience: number;
  }) {
    return {
      id: user.id,
      email: user.email,
      nickname: user.nickname,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      firstName: user.firstName,
      lastName: user.lastName,
      birthDate: user.birthDate,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      bannerUrl: user.bannerUrl,
      profileDescription: user.profileDescription,
      accountLevel: user.accountLevel,
      experience: user.experience,
    };
  }
}
