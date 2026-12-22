import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ConfigEnv } from '../common/config/config';
import { buildDataSourceOptions } from './data-source-options';

const { db } = ConfigEnv();

export default new DataSource({
  ...buildDataSourceOptions(db),
  logging: true,
});
