import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { REDIS_CLIENT, RedisClient } from '@/redis/redis.module';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({ namespace: '/tracking', cors: { origin: '*' } })
@Injectable()
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(TrackingGateway.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: RedisClient,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      if (!token) {
        client.disconnect();
        return;
      }
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('jwt.secret') ?? 'chop-now-secret',
      });
      if (payload.role !== 'RIDER') {
        client.disconnect();
        return;
      }
      client.data.userId = payload.sub;
      client.data.role = payload.role;
    } catch (error) {
      this.logger.warn(`Tracking socket authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {}

  @SubscribeMessage('delivery:location:update')
  async onLocationUpdate(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    const { deliveryId, lat, lng } = data || {};
    if (client.data.role !== 'RIDER' || !client.data.userId) {
      return { event: 'error', data: { message: 'Rider authentication required' } };
    }
    if (typeof deliveryId !== 'string' || !deliveryId) {
      return { event: 'error', data: { message: 'Delivery required' } };
    }
    if (typeof lat !== 'number' || typeof lng !== 'number') return { event: 'error', data: { message: 'Invalid coords' } };
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return { event: 'error', data: { message: 'Invalid coords' } };
    const riderId = client.data.userId;
    const key = `rider:loc:${riderId}`;
    await this.redis.set(key, JSON.stringify({ lat, lng, ts: Date.now() }), 'EX', 60);
    this.server.to(`delivery:${deliveryId}`).emit('delivery:location:updated', { deliveryId, lat, lng });
    return { event: 'ack', data: { ok: true } };
  }

  @SubscribeMessage('rider:online')
  async onOnline(@ConnectedSocket() client: Socket) {
    await this.redis.set(`rider:online:${client.data.userId}`, '1', 'EX', 300);
    return { event: 'ack', data: { ok: true } };
  }

  @SubscribeMessage('rider:offline')
  async onOffline(@ConnectedSocket() client: Socket) {
    await this.redis.del(`rider:online:${client.data.userId}`);
    return { event: 'ack', data: { ok: true } };
  }
}
