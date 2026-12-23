import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Database from 'better-sqlite3';
import { DEFAULT_DB_PATH } from '../paths';
import { SCHEMA } from './schema.sql';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly db: Database.Database;

  constructor() {
    const path = process.env.DB_PATH || DEFAULT_DB_PATH;
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new Database(path);
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('journal_mode = WAL');
    this.db.exec(SCHEMA);
  }

  all<Row>(sql: string, params: object = {}): Row[] {
    return this.db.prepare(sql).all(params) as Row[];
  }

  get<Row>(sql: string, params: object = {}): Row | undefined {
    return this.db.prepare(sql).get(params) as Row | undefined;
  }

  /** Выполняет INSERT и возвращает id новой строки. */
  insert(sql: string, params: object): number {
    return Number(this.db.prepare(sql).run(params).lastInsertRowid);
  }

  run(sql: string, params: object = {}): void {
    this.db.prepare(sql).run(params);
  }

  /** Любое исключение внутри work откатывает все изменения. */
  transaction<Result>(work: () => Result): Result {
    return this.db.transaction(work).immediate();
  }

  onModuleDestroy(): void {
    this.db.close();
  }
}
