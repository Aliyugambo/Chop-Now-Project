import {
  Controller,
  ParseFilePipeBuilder,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { UploadsService } from './uploads.service';
import { Public } from '@/common/decorators/public.decorator';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('images')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { image: { type: 'string', format: 'binary' } },
      required: ['image'],
    },
  })
  @ApiOperation({
    summary: 'Upload a restaurant, menu, or menu item image',
    description:
      'Uploads a JPEG, PNG, or WebP image to Cloudinary and returns its secure URL. Send the returned URL as coverImage for a restaurant banner, or imageUrl for a menu or menu item.',
  })
  async uploadImage(
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addMaxSizeValidator({ maxSize: MAX_IMAGE_SIZE_BYTES })
        .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
        .build()
    )
    image: Express.Multer.File
  ) {
    return this.uploadsService.uploadImage(image);
  }

  @Public()
  @Post('rider-documents')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { image: { type: 'string', format: 'binary' } },
      required: ['image'],
    },
  })
  @ApiOperation({
    summary: 'Upload a rider document during public registration',
  })
  async uploadRiderDocument(
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addMaxSizeValidator({ maxSize: MAX_IMAGE_SIZE_BYTES })
        .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
        .build()
    )
    image: Express.Multer.File
  ) {
    return this.uploadsService.uploadImage(image, 'chop-now/rider-documents');
  }
}
