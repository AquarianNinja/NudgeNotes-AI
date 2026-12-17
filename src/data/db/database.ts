import * as SQLite from 'expo-sqlite';
import { migrate, type MigratableDb } from './migrations';

export const DATABASE_NAME = 'minuteglass.db';

export async function openDatabase(name: string = DATABASE_NAME): Promise<SQLite.SQLiteDatabase> {
  const db = SQLite.openDatabaseSync(name);
  await migrate(db as unknown as MigratableDb);
  return db;
}
