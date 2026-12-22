import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateAddressDto, UpdateAddressDto } from './dto';

@Injectable()
export class AddressService {
  private readonly logger = new Logger(AddressService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async findAll(userId: string) {
    const addresses = await this.prismaService.address.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      orderBy: {
        isDefault: 'desc',
        createdAt: 'desc',
      },
    });

    return {
      success: true,
      message: 'Addresses retrieved successfully',
      data: addresses,
    };
  }

  async findOne(userId: string, addressId: string) {
    const address = await this.prismaService.address.findFirst({
      where: {
        id: addressId,
        userId,
        deletedAt: null,
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    return {
      success: true,
      message: 'Address retrieved successfully',
      data: address,
    };
  }

  async create(userId: string, dto: CreateAddressDto) {
    if (dto.isDefault) {
      await this.prismaService.address.updateMany({
        where: {
          userId,
          isDefault: true,
          deletedAt: null,
        },
        data: { isDefault: false },
      });
    }

    const address = await this.prismaService.address.create({
      data: {
        userId,
        recipientName: dto.recipientName,
        recipientPhone: dto.recipientPhone,
        addressLine: dto.addressLine,
        city: dto.city,
        state: dto.state,
        latitude: dto.latitude,
        longitude: dto.longitude,
        label: dto.label,
        isDefault: dto.isDefault ?? false,
      },
    });

    return {
      success: true,
      message: 'Address created successfully',
      data: address,
    };
  }

  async update(userId: string, addressId: string, dto: UpdateAddressDto) {
    const address = await this.prismaService.address.findFirst({
      where: {
        id: addressId,
        userId,
        deletedAt: null,
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    const updateData: Record<string, any> = {};

    if (dto.recipientName !== undefined) {
      updateData.recipientName = dto.recipientName;
    }

    if (dto.recipientPhone !== undefined) {
      updateData.recipientPhone = dto.recipientPhone;
    }

    if (dto.addressLine !== undefined) {
      updateData.addressLine = dto.addressLine;
    }

    if (dto.city !== undefined) {
      updateData.city = dto.city;
    }

    if (dto.state !== undefined) {
      updateData.state = dto.state;
    }

    if (dto.latitude !== undefined) {
      updateData.latitude = dto.latitude;
    }

    if (dto.longitude !== undefined) {
      updateData.longitude = dto.longitude;
    }

    if (dto.label !== undefined) {
      updateData.label = dto.label;
    }

    const updatedAddress = await this.prismaService.address.update({
      where: { id: addressId },
      data: updateData,
    });

    return {
      success: true,
      message: 'Address updated successfully',
      data: updatedAddress,
    };
  }

  async setAsDefault(userId: string, addressId: string) {
    const address = await this.prismaService.address.findFirst({
      where: {
        id: addressId,
        userId,
        deletedAt: null,
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    if (address.isDefault) {
      return {
        success: true,
        message: 'Address is already the default',
        data: address,
      };
    }

    await this.prismaService.$transaction(async (tx) => {
      await tx.address.updateMany({
        where: {
          userId,
          isDefault: true,
          deletedAt: null,
        },
        data: { isDefault: false },
      });

      await tx.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      });
    });

    const updatedAddress = await this.prismaService.address.findUnique({
      where: { id: addressId },
    });

    return {
      success: true,
      message: 'Address set as default',
      data: updatedAddress,
    };
  }

  async remove(userId: string, addressId: string) {
    const address = await this.prismaService.address.findFirst({
      where: {
        id: addressId,
        userId,
        deletedAt: null,
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    if (address.isDefault) {
      const otherAddresses = await this.prismaService.address.findMany({
        where: {
          userId,
          deletedAt: null,
          id: { not: addressId },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (otherAddresses.length === 0) {
        throw new BadRequestException(
          'Cannot delete the only address. Please create another address first.'
        );
      }

      await this.prismaService.address.update({
        where: { id: otherAddresses[0].id },
        data: { isDefault: true },
      });
    }

    await this.prismaService.address.update({
      where: { id: addressId },
      data: { deletedAt: new Date() },
    });

    return {
      success: true,
      message: 'Address deleted successfully',
    };
  }
}
