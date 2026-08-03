import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn } from 'typeorm';
import { Broadcast } from './broadcast.entity';

@Entity()
export class LiveSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true, type: 'timestamp' })
  startedAt: Date;

  @Column({ nullable: true, type: 'timestamp' })
  endedAt: Date;

  @Column({ nullable: true })
  peakViewers: number;

  @Column({ nullable: true })
  avgViewers: number;

  @Column({
    type: 'enum',
    enum: ['draft', 'live', 'ended'],
    default: 'draft',
  })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Broadcast, broadcast => broadcast.id)
  broadcast: Broadcast;
}