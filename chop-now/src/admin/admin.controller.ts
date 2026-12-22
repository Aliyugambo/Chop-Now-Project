import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Req,
  ConflictException,
  BadRequestException,
  Query,
  Param,
  NotFoundException,
  Patch,
  Delete,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '@/common/decorators/roles.decorator';
import { Permissions } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { Public } from '@/common/decorators/public.decorator';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/database/prisma.service';
import { OrderGateway } from '@/orders/order.gateway';

@ApiTags('Admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(
    private readonly configService: ConfigService,
    private readonly prismaService: PrismaService,
    private readonly orderGateway: OrderGateway,
  ) {}

  @Get('dashboard')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Admin dashboard - requires ADMIN or SUPER_ADMIN role' })
  @ApiResponse({ status: 200, description: 'Access granted' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  async dashboard(@Req() req: any) {
    const [totalUsers, totalRestaurants, pendingRestaurants, pendingRestaurantsList, totalOrders, totalRevenue, pendingPayments] =
      await Promise.all([
        this.prismaService.user.count(),
        this.prismaService.restaurant.count(),
        this.prismaService.restaurant.count({ where: { status: 'PENDING' } }),
        this.prismaService.restaurant.findMany({
          where: { status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            name: true,
            createdAt: true,
            Owner: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        }),
        this.prismaService.order.count(),
        this.prismaService.order.aggregate({ _sum: { total: true } }),
        this.prismaService.payment.count({ where: { status: 'PENDING' } }),
      ]);

    return {
      success: true,
      message: 'Admin dashboard data',
      data: {
        totalUsers,
        totalRestaurants,
        pendingRestaurants,
        totalOrders,
        totalRevenue: totalRevenue._sum.total ?? 0,
        pendingPayments,
        ordersByStatus: [],
        monthlyRevenue: [],
        topRestaurants: [],
        pendingRestaurantsList: pendingRestaurantsList.map((restaurant) => ({
          id: restaurant.id,
          name: restaurant.name,
          ownerName: `${restaurant.Owner.firstName} ${restaurant.Owner.lastName}`.trim(),
          createdAt: restaurant.createdAt,
        })),
      },
    };
  }

  @Get('users')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'List all users - requires ADMIN or SUPER_ADMIN role',
  })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  async listUsers(@Req() req: any) {
    const users = await this.prismaService.user.findMany({
      where: { status: { not: 'DELETED' } },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        profileImage: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      message: 'Users retrieved successfully',
      data: users,
    };
  }

  @Delete('users/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a user account' })
  async deleteUser(@Param('id') id: string, @Req() req: any) {
    if (id === req.user?.id) {
      throw new BadRequestException('You cannot delete your own account');
    }

    const target = await this.prismaService.user.findUnique({
      where: { id },
      select: { id: true, role: true, status: true },
    });
    if (!target) {
      throw new NotFoundException('User not found');
    }
    if (target.status === 'DELETED') {
      throw new BadRequestException('User is already deleted');
    }

    const callerRole = req.user?.role;
    if (
      callerRole !== UserRole.SUPER_ADMIN
      && (target.role === UserRole.ADMIN || target.role === UserRole.SUPER_ADMIN)
    ) {
      throw new ForbiddenException('Only a super admin can delete admin accounts');
    }

    await this.prismaService.user.update({
      where: { id },
      data: { status: 'DELETED' },
    });

    return {
      success: true,
      message: 'User deleted successfully',
      data: { id },
    };
  }

  @Get('riders/pending')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List riders pending verification' })
  async listPendingRiders() {
    const riders = await this.prismaService.rider.findMany({
      where: { isVerified: false },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            firstName: true,
            lastName: true,
            role: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return {
      success: true,
      message: 'Pending riders retrieved successfully',
      data: riders,
    };
  }

  @Post('riders/:id/verify')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Approve a rider registration' })
  async verifyRider(@Param('id') id: string) {
    const rider = await this.prismaService.rider.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!rider) throw new NotFoundException('Rider not found');
    if (rider.user.role !== 'RIDER') {
      throw new BadRequestException('User is not a rider');
    }

    const updated = await this.prismaService.rider.update({
      where: { id },
      data: { isVerified: true, status: 'OFFLINE' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });
    return {
      success: true,
      message: 'Rider verified successfully',
      data: updated,
    };
  }

  @Post('users')
  @Roles(UserRole.SUPER_ADMIN)
  @Permissions('CREATE:USER')
  @ApiOperation({
    summary: 'Create a new user - requires SUPER_ADMIN role and CREATE:USER permission',
  })
  @ApiResponse({ status: 201, description: 'User created' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 403, description: 'Insufficient role or permission' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  async createUser(@Body() body: any, @Req() req: any) {
    const { email, phone, password, firstName, lastName, role } = body;

    if (!email || !password || !firstName || !lastName) {
      throw new BadRequestException('Email, password, firstName, and lastName are required');
    }

    const existingUser = await this.prismaService.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    if (phone) {
      const existingPhone = await this.prismaService.user.findUnique({
        where: { phone },
      });

      if (existingPhone) {
        throw new ConflictException('Phone number already registered');
      }
    }

    const bcryptRounds = this.configService.get<number>('bcrypt.rounds') ?? 10;
    const hashedPassword = await bcrypt.hash(password, bcryptRounds);

    const user = await this.prismaService.user.create({
      data: {
        email,
        phone: phone || null,
        password: hashedPassword,
        firstName,
        lastName,
        role: role || 'CUSTOMER',
        status: 'ACTIVE',
        isVerified: true,
        emailVerifiedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        profileImage: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      message: 'User created successfully',
      data: { user },
    };
  }

  @Get('restaurant/:id/menu')
  @Permissions('READ:MENU_ITEM')
  @ApiOperation({ summary: 'View restaurant menu - requires READ:MENU_ITEM permission' })
  @ApiResponse({ status: 200, description: 'Menu data' })
  @ApiResponse({ status: 403, description: 'Insufficient permission' })
  getMenu(@Req() req: any) {
    return {
      success: true,
      message: 'Restaurant menu',
      data: { user: req.user },
    };
  }

  @Post('orders')
  @Permissions('CREATE:ORDER')
  @ApiOperation({ summary: 'Create order - requires CREATE:ORDER permission' })
  @ApiResponse({ status: 201, description: 'Order created' })
  @ApiResponse({ status: 403, description: 'Insufficient permission' })
  createOrder(@Body() body: any, @Req() req: any) {
    return {
      success: true,
      message: 'Order created',
      data: { order: body, user: req.user },
    };
  }

  @Get('orders')
  @Permissions('READ:ORDER')
  @ApiOperation({ summary: 'List all orders - requires READ:ORDER permission' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Insufficient permission' })
  async listOrders(
    @Query('filter') filter?: string,
    @Query('limit') limit?: string,
  ) {
    const where: any = {};
    if (filter && filter !== 'today') {
      const now = new Date();
      if (filter === '7d') now.setDate(now.getDate() - 7);
      else if (filter === '30d') now.setDate(now.getDate() - 30);
      else if (filter === '90d') now.setDate(now.getDate() - 90);
      where.createdAt = { gte: now };
    }

    const take = limit ? parseInt(limit, 10) : 50;

    const [orders, total] = await Promise.all([
      this.prismaService.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          restaurant: { select: { id: true, name: true } },
          items: true,
          payments: true,
          delivery: {
            include: {
              rider: { select: { id: true, userId: true, status: true, isVerified: true } },
              history: { orderBy: { createdAt: 'asc' } },
            },
          },
        },
      }),
      this.prismaService.order.count({ where }),
    ]);

    return {
      success: true,
      message: 'Orders retrieved successfully',
      data: orders,
    };
  }

  @Get('orders/:id')
  @Permissions('READ:ORDER')
  @ApiOperation({ summary: 'Get an order detail - requires READ:ORDER permission' })
  @ApiResponse({ status: 200, description: 'Order retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Insufficient permission' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async getOrder(@Param('id') id: string) {
    const order = await this.prismaService.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        restaurant: { select: { id: true, name: true, slug: true } },
        items: true,
        payments: true,
        delivery: {
          include: {
            rider: { select: { id: true, userId: true, status: true, isVerified: true } },
            history: { orderBy: { createdAt: 'asc' } },
          },
        },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return {
      success: true,
      message: 'Order retrieved successfully',
      data: order,
    };
  }

  @Get('payments')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all payments' })
  @ApiResponse({ status: 200, description: 'Payments retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Insufficient permission' })
  async listPayments(
    @Query('filter') filter?: string,
    @Query('limit') limit?: string,
  ) {
    const where: any = {};
    if (filter && filter !== 'all') {
      where.status = filter;
    }

    const take = limit ? parseInt(limit, 10) : 50;

    const [payments, total] = await Promise.all([
      this.prismaService.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              status: true,
              total: true,
              user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
              restaurant: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.prismaService.payment.count({ where }),
    ]);

    return {
      success: true,
      message: 'Payments retrieved successfully',
      data: payments,
      total,
    };
  }

  @Post('payments/:id/confirm')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Manually confirm a payment' })
  @ApiResponse({ status: 200, description: 'Payment confirmed successfully' })
  @ApiResponse({ status: 403, description: 'Insufficient permission' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async confirmPayment(
    @Param('id') id: string,
  ) {
    const payment = await this.prismaService.payment.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
            restaurant: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status === 'SUCCESSFUL') {
      return {
        success: true,
        message: 'Payment already confirmed',
        data: payment,
      };
    }

    await this.prismaService.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id },
        data: {
          status: 'SUCCESSFUL',
          paidAt: new Date(),
        },
      });

    });

    const updated = await this.prismaService.payment.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
            restaurant: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!updated) {
      throw new NotFoundException('Payment not found after confirmation');
    }

    const formatted = {
      id: updated.id,
      orderNumber: updated.order.orderNumber,
      status: updated.status,
      orderStatus: updated.order.status,
      amount: updated.amount,
      method: updated.method,
      reference: updated.reference,
      paidAt: updated.paidAt,
      restaurant: { id: updated.order.restaurant.id, name: updated.order.restaurant.name },
      userId: updated.order.userId,
      user: updated.order.user,
    };

    this.orderGateway.emitPaymentConfirmed(formatted);

    return {
      success: true,
      message: 'Payment confirmed successfully',
      data: updated,
    };
  }
}
