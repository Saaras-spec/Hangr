import type { User } from '@hangr/db';
import type { UserDto } from '@hangr/shared';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

export interface GoogleProfileInput {
  googleId: string;
  email: string;
  name: string | null;
  image: string | null;
}

export interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  toUserDto(user: User): UserDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      createdAt: user.createdAt.toISOString(),
    };
  }

  async upsertGoogleUser(input: GoogleProfileInput): Promise<UserDto> {
    const { googleId, email, name, image } = input;

    const existingByGoogleId = await this.prisma.client.user.findUnique({
      where: { googleId },
    });

    if (existingByGoogleId) {
      const updated = await this.prisma.client.user.update({
        where: { id: existingByGoogleId.id },
        data: {
          email,
          name: name ?? existingByGoogleId.name,
          image: image ?? existingByGoogleId.image,
        },
      });
      return this.toUserDto(updated);
    }

    const existingByEmail = await this.prisma.client.user.findUnique({
      where: { email },
    });

    if (existingByEmail) {
      const updated = await this.prisma.client.user.update({
        where: { id: existingByEmail.id },
        data: {
          googleId,
          name: name ?? existingByEmail.name,
          image: image ?? existingByEmail.image,
        },
      });
      return this.toUserDto(updated);
    }

    const created = await this.prisma.client.user.create({
      data: {
        googleId,
        email,
        name,
        image,
      },
    });
    return this.toUserDto(created);
  }

  async findUserById(userId: string): Promise<UserDto | null> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
    });
    return user ? this.toUserDto(user) : null;
  }

  signAccessToken(user: UserDto): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };
    return this.jwtService.sign(payload);
  }
}
