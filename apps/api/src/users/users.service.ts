import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../storage/s3.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
  ) {}

  async deleteUserAndData(userId: string): Promise<void> {
    await this.s3Service.deletePrefix(`users/${userId}/`);
    await this.prisma.client.user.delete({
      where: { id: userId },
    });
  }
}
