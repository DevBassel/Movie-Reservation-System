import { Category } from 'src/modules/category/entities/category.entity';
import { Media } from 'src/modules/media/entities/media.entity';
import { decimalTransformer } from 'src/common/utils/decimal.transformer';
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

@Entity()
@Check('CHK_movie_rows_positive', '"rows" > 0')
@Check('CHK_movie_seatsPerRow_positive', '"seatsPerRow" > 0')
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
  rows: number;

  @Column()
  seatsPerRow: number;

  @Column()
  seats: number;

  @Column('numeric', {
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  price: number;

  @Column({ default: 0 })
  reservs: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
