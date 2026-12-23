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

@Entity()
@Index('IDX_order_userId', ['userId'])
@Index('IDX_order_movieId', ['movieId'])
@Index('IDX_order_status', ['status'])
@Index('UQ_order_active_user_movie', ['userId', 'movieId'], {
  unique: true,
  where: `"status" IN ('pending', 'successed')`,
})
@Check('CHK_order_seats_positive', '"seats" > 0')
@Check('CHK_order_total_non_negative', '"total" >= 0')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  user: User;

  @Column()
  userId: string;

  @ManyToOne(() => Movie, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  movie: Movie;

  @Column()
  movieId: string;

  @Column({ enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  @Column()
  total: number;

  @Column({ nullable: true })
  paymentId: string;

  @Column()
  seats: number;

  @OneToOne(() => Reservat, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  reservat: Reservat;

  @Column({ nullable: true })
  reservatId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
