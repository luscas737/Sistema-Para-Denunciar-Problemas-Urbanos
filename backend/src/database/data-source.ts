import { DataSource, DataSourceOptions } from 'typeorm';
import { config as dotenvConfig } from 'dotenv';

dotenvConfig();

export const opcoesBanco: DataSourceOptions = {
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [
    __dirname + '/migrations/*{.ts,.js}',
    __dirname + '/../migracoes/*{.ts,.js}',
  ],
  synchronize: false,
  logging: process.env.LOG_QUERIES === 'true' ? ['query', 'error'] : false,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
};

export default new DataSource(opcoesBanco);
