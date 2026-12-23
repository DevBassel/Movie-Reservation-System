import { Movie } from 'src/modules/movies/entities/movie.entity';
import { User } from 'src/modules/users/entities/user.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity()
export class Reservat {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  user: User;

  @Column()
  userId: number;

  @OneToOne(() => Movie, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  movie: Movie;

  @Column()
  seats: number;

  @Column('text', { array: true, default: '{}' })
  seatLabels: string[];

  @Column()
  movieId: number;

  @CreateDateColumn()
  createdAt: Date;
}
