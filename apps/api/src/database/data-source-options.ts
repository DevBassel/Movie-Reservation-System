import { join } from 'path';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { IDB } from '../common/config/env.interface';
import { ENTITIES } from './entities';

export const MIGRATIONS_TABLE = 'migrations';

export const buildDataSourceOptions = (db: IDB): PostgresConnectionOptions => ({
  type: 'postgres',
  host: db.host,
  port: db.port,
  username: db.username,
  password: db.password,
  database: db.name,
  entities: ENTITIES,
  migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
  migrationsTableName: MIGRATIONS_TABLE,
  synchronize: false,
  migrationsRun: false,
});
