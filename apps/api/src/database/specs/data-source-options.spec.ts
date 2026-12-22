import { join } from 'path';
import { ENTITIES } from '../entities';
import { buildDataSourceOptions } from '../data-source-options';

describe('buildDataSourceOptions', () => {
  const db = {
    name: 'movie_reservation',
    host: 'db.local',
    port: 5433,
    username: 'postgres',
    password: 'secret',
  };

  it('builds postgres options with explicit entities and migrations', () => {
    const options = buildDataSourceOptions(db);

    expect(options.type).toBe('postgres');
    expect(options.host).toBe('db.local');
    expect(options.port).toBe(5433);
    expect(options.username).toBe('postgres');
    expect(options.password).toBe('secret');
    expect(options.database).toBe('movie_reservation');
    expect(options.entities).toEqual(ENTITIES);
    expect(options.entities).toHaveLength(6);
    expect(options.migrations).toEqual([
      join(__dirname, '..', 'migrations', '*{.ts,.js}'),
    ]);
    expect(options.migrationsTableName).toBe('migrations');
    expect(options.synchronize).toBe(false);
    expect(options.migrationsRun).toBe(false);
  });
});
