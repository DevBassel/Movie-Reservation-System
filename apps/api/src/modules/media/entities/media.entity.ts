import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Media {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  url: string;

  @Column()
  cloudId: string;

  @Column()
  format: string;

  @Column({ nullable: true })
  lowUrl: string;

  @Column({ nullable: true })
  lowCloudId: string;
}
