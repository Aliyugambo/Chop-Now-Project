import { Controller, Post, Get, Patch, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { CouponService } from './coupon.service';
import { PrismaService } from '@/database/prisma.service';

@ApiTags('Coupons')
@Controller('coupons')
export class CouponController {
  constructor(private readonly service: CouponService, private readonly prisma: PrismaService) {}

  @Get('offers')
  @Public()
  @ApiOperation({ summary: 'List active offers for the home screen' })
  async offers() {
    const now = new Date();
    const offers = await this.prisma.coupon.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        expiresAt: { gte: now },
        OR: [{ restaurantId: null }, { restaurant: { status: 'ACTIVE' } }],
      },
      select: {
        id: true,
        code: true,
        description: true,
        type: true,
        value: true,
        minimumOrder: true,
        maxDiscount: true,
        expiresAt: true,
      },
      orderBy: { expiresAt: 'asc' },
    });

    return {
      success: true,
      message: 'Offers retrieved successfully',
      data: offers,
    };
  }

  @Post('validate') @ApiBearerAuth() @ApiOperation({summary:'Validate coupon'}) async validate(@Body() dto: any, @CurrentUser() u: any) {
    const r = await this.service.resolveCoupon(dto.code, dto.restaurantId, dto.subtotal ?? 0, u.id);
    return { success: true, message: 'Valid', data: r };
  }
}

@ApiTags('Vendor Coupons')
@Controller('vendor/coupons')
export class VendorCouponController {
  constructor(private readonly prisma: PrismaService) {}
  @Post() @ApiBearerAuth() @ApiOperation({summary:'Create coupon'}) async create(@Body() dto: any, @CurrentUser() u: any) {
    if (dto.restaurantId) {
      const r = await this.prisma.restaurant.findUnique({ where: { id: dto.restaurantId } });
      if (!r || r.ownerId !== u.id) throw new (require('@nestjs/common').ForbiddenException)('Not authorized');
    }
    return this.prisma.coupon.create({ data: dto });
  }
  @Get() @ApiBearerAuth() @ApiOperation({summary:'List coupons'}) list() { return this.prisma.coupon.findMany(); }
  @Patch(':id') @ApiBearerAuth() @ApiOperation({summary:'Update coupon'}) async update(@Param('id') id: string, @Body() dto: any, @CurrentUser() u: any) {
    const c = await this.prisma.coupon.findUnique({ where: { id } });
    if (c?.restaurantId) {
      const r = await this.prisma.restaurant.findUnique({ where: { id: c.restaurantId } });
      if (!r || r.ownerId !== u.id) throw new (require('@nestjs/common').ForbiddenException)('Not authorized');
    }
    return this.prisma.coupon.update({ where: { id }, data: dto });
  }
  @Delete(':id') @ApiBearerAuth() @ApiOperation({summary:'Delete coupon'}) async remove(@Param('id') id: string, @CurrentUser() u: any) {
    const c = await this.prisma.coupon.findUnique({ where: { id } });
    if (c?.restaurantId) {
      const r = await this.prisma.restaurant.findUnique({ where: { id: c.restaurantId } });
      if (!r || r.ownerId !== u.id) throw new (require('@nestjs/common').ForbiddenException)('Not authorized');
    }
    return this.prisma.coupon.delete({ where: { id } });
  }
}
