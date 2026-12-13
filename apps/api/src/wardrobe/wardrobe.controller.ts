import {
  type ClothingItemDto,
  type CreateClothingItemInput,
  CreateClothingItemSchema,
  IdParamSchema,
  type ListWardrobeQuery,
  ListWardrobeQuerySchema,
  type PaginatedWardrobeResponse,
  type RequestUploadUrlInput,
  RequestUploadUrlSchema,
  type UpdateClothingItemInput,
  UpdateClothingItemSchema,
  type UploadUrlResponse,
} from '@hangr/shared';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { type AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { WardrobeService } from './wardrobe.service';

@Controller('wardrobe')
@UseGuards(JwtAuthGuard)
export class WardrobeController {
  constructor(private readonly wardrobeService: WardrobeService) {}

  @Post('upload-url')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async createUploadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(RequestUploadUrlSchema)) body: RequestUploadUrlInput,
  ): Promise<UploadUrlResponse> {
    return this.wardrobeService.createUploadUrl(user.id, body);
  }

  @Post('items')
  async createItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateClothingItemSchema)) body: CreateClothingItemInput,
  ): Promise<ClothingItemDto> {
    return this.wardrobeService.createItem(user.id, body);
  }

  @Get('items')
  async listItems(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(ListWardrobeQuerySchema)) query: ListWardrobeQuery,
  ): Promise<PaginatedWardrobeResponse> {
    return this.wardrobeService.listItems(user.id, query);
  }

  @Get('items/:id')
  async getItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: string,
  ): Promise<ClothingItemDto> {
    return this.wardrobeService.getItem(user.id, id);
  }

  @Patch('items/:id')
  async updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: string,
    @Body(new ZodValidationPipe(UpdateClothingItemSchema)) body: UpdateClothingItemInput,
  ): Promise<ClothingItemDto> {
    return this.wardrobeService.updateItem(user.id, id, body);
  }

  @Delete('items/:id')
  @HttpCode(HttpStatus.OK)
  async deleteItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: string,
  ): Promise<{ deleted: true }> {
    return this.wardrobeService.deleteItem(user.id, id);
  }
}
