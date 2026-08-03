import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { BroadcastService } from './broadcast.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('broadcasts')
export class BroadcastController {
  constructor(private broadcastService: BroadcastService) {}

  @Get()
  async findAll() {
    return [];
  }

  @Post()
  async create(@Body() data: any) {
    return { id: 'test', ...data };
  }

  @Post(':id/start')
  async start(@Param('id') id: string) {
    return { success: true, id };
  }

  @Post(':id/end')
  async end(@Param('id') id: string) {
    return { success: true, id };
  }
}