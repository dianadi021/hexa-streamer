import { Injectable } from '@nestjs/common';

@Injectable()
export class BroadcastService {
  async createBroadcast(userId: string, data: any) {
    return { id: 'test', ...data };
  }

  async startBroadcast(id: string, userId: string) {
    return { success: true };
  }

  async endBroadcast(id: string, userId: string) {
    return { success: true };
  }
}