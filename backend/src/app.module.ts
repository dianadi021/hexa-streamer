import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { BroadcastModule } from './broadcast/broadcast.module';
import { StudioModule } from './studio/studio.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { User } from './entities/user.entity';
import { Broadcast } from './entities/broadcast.entity';
import { LiveSession } from './entities/live-session.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USER || 'streamhub',
      password: process.env.DB_PASSWORD || 'streamhub123',
      database: process.env.DB_NAME || 'streamhub',
      entities: [User, Broadcast, LiveSession],
      synchronize: true,
    }),
    AuthModule,
    BroadcastModule,
    StudioModule,
    AnalyticsModule,
  ],
})
export class AppModule {}