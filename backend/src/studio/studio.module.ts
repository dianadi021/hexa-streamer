import { Module } from '@nestjs/common';
import { StudioGateway } from './studio.gateway';

@Module({
  providers: [StudioGateway],
  exports: [StudioGateway],
})
export class StudioModule {}