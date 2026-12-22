import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

export interface OrderGatewayClientData {
  userId?: string;
  role?: string;
  restaurantId?: string;
}

@WebSocketGateway({
  namespace: '/orders',
  cors: { origin: '*' },
  transports: ['websocket', 'polling'],
})
@Injectable()
export class OrderGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(OrderGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      if (!token) {
        this.logger.warn(`Socket ${client.id} connected without token`);
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('jwt.secret') ?? 'chop-now-secret',
      });

      const clientData = client.data as OrderGatewayClientData;
      clientData.userId = payload.sub || payload.userId;
      clientData.role = payload.role;

      // Join role-based rooms
      if (clientData.role === 'ADMIN' || clientData.role === 'SUPER_ADMIN') {
        client.join('admins');
        this.logger.log(`Admin ${clientData.userId} joined admins room`);
      }

      if (clientData.role === 'RESTAURANT_OWNER' || clientData.role === 'RESTAURANT_MANAGER') {
        client.join(`vendor:${clientData.userId}`);
        this.logger.log(`Vendor ${clientData.userId} joined vendor room`);
      }

      if (clientData.role === 'RIDER') {
        client.join(`rider:${clientData.userId}`);
        this.logger.log(`Rider ${clientData.userId} joined rider room`);
      }

      // All authenticated users join their personal room
      client.join(`user:${clientData.userId}`);
      this.logger.log(`User ${clientData.userId} connected to order gateway`);
    } catch (err) {
      this.logger.warn(`Socket ${client.id} auth failed: ${err.message}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const clientData = client.data as OrderGatewayClientData;
    if (clientData.userId) {
      this.logger.log(`User ${clientData.userId} disconnected from order gateway`);
    }
  }

  /**
   * Vendors join their restaurant room(s) after authentication.
   * Payload: { restaurantId: string }
   */
  @SubscribeMessage('vendor:join:restaurant')
  async onVendorJoinRestaurant(
    @MessageBody() data: { restaurantId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const clientData = client.data as OrderGatewayClientData;
    if (!clientData.userId) return { event: 'error', data: { message: 'Not authenticated' } };
    if (!data?.restaurantId) return { event: 'error', data: { message: 'restaurantId required' } };

    client.join(`restaurant:${data.restaurantId}`);
    clientData.restaurantId = data.restaurantId;
    this.logger.log(`Vendor ${clientData.userId} joined restaurant ${data.restaurantId}`);
    return { event: 'ack', data: { ok: true } };
  }

  /**
   * Customers join their order room to receive updates for a specific order.
   * Payload: { orderId: string }
   */
  @SubscribeMessage('customer:join:order')
  async onCustomerJoinOrder(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const clientData = client.data as OrderGatewayClientData;
    if (!clientData.userId) return { event: 'error', data: { message: 'Not authenticated' } };
    if (!data?.orderId) return { event: 'error', data: { message: 'orderId required' } };

    client.join(`order:${data.orderId}`);
    this.logger.log(`Customer ${clientData.userId} joined order ${data.orderId}`);
    return { event: 'ack', data: { ok: true } };
  }

  /* ========================================================================
   * Public emit helpers (called by services/controllers, not socket clients)
   * ======================================================================== */

  /**
   * Emit to vendor(s) of a restaurant that a new order was placed.
   */
  emitOrderCreated(restaurantId: string, order: any) {
    this.server.to(`restaurant:${restaurantId}`).emit('order:created', order);
    this.server.to('admins').emit('order:created', order);
    this.logger.log(`Emitted order:created for order ${order.orderNumber} to restaurant ${restaurantId}`);
  }

  /**
   * Emit to customer, vendor, and admins that an order status changed.
   */
  emitOrderStatusChanged(order: any) {
    this.server.to(`user:${order.userId}`).emit('order:status:changed', order);
    this.server.to(`restaurant:${order.restaurantId}`).emit('order:status:changed', order);
    this.server.to(`order:${order.id}`).emit('order:status:changed', order);
    this.server.to('admins').emit('order:status:changed', order);
    this.logger.log(`Emitted order:status:changed for order ${order.orderNumber} -> ${order.status}`);
  }

  /**
   * Emit to customer and admins that a vendor accepted an order.
   */
  emitOrderAccepted(order: any) {
    this.server.to(`user:${order.userId}`).emit('order:accepted', order);
    this.server.to('admins').emit('order:accepted', order);
    this.logger.log(`Emitted order:accepted for order ${order.orderNumber}`);
  }

  /**
   * Emit to customer and admins that a vendor rejected an order.
   */
  emitOrderRejected(order: any) {
    this.server.to(`user:${order.userId}`).emit('order:rejected', order);
    this.server.to('admins').emit('order:rejected', order);
    this.logger.log(`Emitted order:rejected for order ${order.orderNumber}`);
  }

  emitDeliveryAssigned(riderUserId: string, delivery: any) {
    this.server.to(`rider:${riderUserId}`).emit('delivery:assigned', delivery);
    this.server.to('admins').emit('delivery:assigned', delivery);
    this.logger.log(`Emitted delivery:assigned for order ${delivery.orderNumber}`);
  }

  /**
   * Emit to customer and admins that an order was cancelled.
   */
  emitOrderCancelled(order: any) {
    this.server.to(`user:${order.userId}`).emit('order:cancelled', order);
    this.server.to(`restaurant:${order.restaurantId}`).emit('order:cancelled', order);
    this.server.to('admins').emit('order:cancelled', order);
    this.logger.log(`Emitted order:cancelled for order ${order.orderNumber}`);
  }

  /**
   * Emit to customer, vendor, and admins that a payment was confirmed.
   */
  emitPaymentConfirmed(payment: any) {
    this.server.to(`user:${payment.userId}`).emit('payment:confirmed', payment);
    this.server.to(`restaurant:${payment.restaurant.id}`).emit('payment:confirmed', payment);
    this.server.to(`order:${payment.orderNumber}`).emit('payment:confirmed', payment);
    this.server.to('admins').emit('payment:confirmed', payment);
    this.logger.log(`Emitted payment:confirmed for order ${payment.orderNumber}`);
  }
}
