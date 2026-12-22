import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: { actorId?: string; action: string; entity: string; entityId?: string; oldData?: any; newData?: any; ip?: string; userAgent?: string }) {
    const sanitize = (d: any) => {
      if (!d || typeof d !== 'object') return d;
      const clone = { ...d };
      for (const k of ['password', 'accessToken', 'refreshToken', 'secretKey', 'token']) delete clone[k];
      return clone;
    };
    await this.prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        metadata: { old: sanitize(params.oldData), new: sanitize(params.newData), ip: params.ip, userAgent: params.userAgent } as any,
      },
    });
  }
}
