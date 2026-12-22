import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
  async process(job: Job) {
    // async delivery (push/sms/email) placeholder
    return { ok: true };
  }
}
