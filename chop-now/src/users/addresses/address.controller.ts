import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { AddressService } from './address.service';
import { CreateAddressDto, UpdateAddressDto, AddressResponseDto } from './dto';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users/me/addresses')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get()
  @ApiOperation({
    summary: 'List all addresses',
    description:
      'Retrieves all non-deleted addresses for the authenticated user. Addresses are sorted with default first.',
  })
  @ApiResponse({
    status: 200,
    description: 'Addresses retrieved successfully',
    type: [AddressResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(@Req() req: any) {
    return this.addressService.findAll(req.user.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new address',
    description:
      'Creates a new address for the authenticated user. Only one default address is allowed per user.',
  })
  @ApiResponse({
    status: 201,
    description: 'Address created successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(@Req() req: any, @Body() dto: CreateAddressDto) {
    return this.addressService.create(req.user.id, dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a specific address',
    description: 'Retrieves a single address belonging to the authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'Address retrieved successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async findOne(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.addressService.findOne(req.user.id, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update an address',
    description:
      'Updates an address belonging to the authenticated user. Users can only modify their own addresses.',
  })
  @ApiResponse({
    status: 200,
    description: 'Address updated successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async update(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAddressDto
  ) {
    return this.addressService.update(req.user.id, id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an address (soft delete)',
    description:
      'Soft-deletes an address belonging to the authenticated user. Cannot delete the default address if it is the only one.',
  })
  @ApiResponse({ status: 200, description: 'Address deleted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot delete the only address' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async remove(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.addressService.remove(req.user.id, id);
  }

  @Post(':id/default')
  @ApiOperation({
    summary: 'Set address as default',
    description:
      'Sets a specific address as the default for the authenticated user. Unsets any previously set default address.',
  })
  @ApiResponse({ status: 200, description: 'Address set as default', type: AddressResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async setDefault(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.addressService.setAsDefault(req.user.id, id);
  }
}
