import { Movie } from 'src/modules/movies/entities/movie.entity';
import { User } from 'src/modules/users/entities/user.entity';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrderStatus } from '../enums/order-status.enum';
import { Reservat } from 'src/modules/reservat/entities/reservat.entity';
import { decimalTransformer } from 'src/common/utils/decimal.transformer';

@Entity()
@Index('IDX_order_userId', ['userId'])
@Index('IDX_order_movieId', ['movieId'])
@Index('IDX_order_status', ['status'])
@Index('IDX_order_status_expiresAt', ['status', 'expiresAt'])
@Index('UQ_order_active_user_movie', ['userId', 'movieId'], {
  unique: true,
  where: `"status" IN ('pending', 'successed')`,
})
@Check('CHK_order_seats_positive', '"seats" > 0')
@Check('CHK_order_total_non_negative', '"total" >= 0')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  user: User;

  @Column()
  userId: number;

  @ManyToOne(() => Movie, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  movie: Movie;

  @Column()
  movieId: number;

  @Column({ enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  @Column('numeric', {
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  total: number;

  @Column({ nullable: true })
  paymentId: string;

  @Column()
  seats: number;

  @Column('text', { array: true, default: '{}' })
  seatLabels: string[];

  @Column({ nullable: true })
  expiresAt: Date | null;

  @OneToOne(() => Reservat, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  reservat: Reservat;

  @Column({ nullable: true })
  reservatId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
