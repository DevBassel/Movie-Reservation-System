import { Category } from 'src/modules/category/entities/category.entity';
import { Media } from 'src/modules/media/entities/media.entity';
import {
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

@Entity()
export class Movie {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  @Index('UQ_movie_slug', { unique: true })
  slug: string;

  @OneToOne(() => Media, {
    createForeignKeyConstraints: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  poster: Media;

  @Column()
  discription: string;

  @Column()
  showtime: Date;

  @ManyToOne(() => Category, { createForeignKeyConstraints: false })
  @JoinColumn()
  category: Category;

  @Column()
  categoryId: number;

  @Column()
  seats: number;

  @Column()
  price: number;

  @Column({ default: 0 })
  reservs: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
