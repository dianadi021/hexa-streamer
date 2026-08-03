import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity()
export class Broadcast {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ nullable: true })
  thumbnailUrl: string;

  @Column({
    type: 'enum',
    enum: ['draft', 'scheduled', 'live', 'ended'],
    default: 'draft',
  })
  status: string;

  @Column({
    type: 'enum',
    enum: ['public', 'unlisted', 'private'],
    default: 'public',
  })
  privacyStatus: string;

  @Column({ nullable: true })
  youtubeBroadcastId: string;

  @Column({ nullable: true })
  youtubeStreamId: string;

  @Column({ nullable: true })
  rtmpUrl: string;

  @Column({ nullable: true })
  streamKey: string;

  @Column({ nullable: true, type: 'timestamp' })
  scheduledAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, user => user.id)
  user: User;
}