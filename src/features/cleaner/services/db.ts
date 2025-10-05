import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite'

let _conn: SQLiteDBConnection | null = null
const sqlite = new SQLiteConnection(CapacitorSQLite)

async function ensureColumns(db: SQLiteDBConnection) {
    const res = await db.query(`PRAGMA table_info(media_metrics)`)
    const cols = new Set((res.values || []).map((r: any) => r.name as string))
    const stmts: string[] = []
    if (!cols.has('faces')) stmts.push('ALTER TABLE media_metrics ADD COLUMN faces INTEGER')
    if (!cols.has('faceScore')) stmts.push('ALTER TABLE media_metrics ADD COLUMN faceScore REAL')
    for (const s of stmts) { try { await db.execute(s) } catch {} }
}

export async function getDb() {
    if (_conn) return _conn
    const db = await sqlite.createConnection('gallery_cleaner', false, 'no-encryption', 1, false)
    await db.open()
    await db.execute(`
    CREATE TABLE IF NOT EXISTS media_metrics (
      uri TEXT PRIMARY KEY,
      version TEXT NOT NULL,
      dhash64 TEXT NOT NULL,
      sharpness REAL NOT NULL,
      updatedAt INTEGER NOT NULL
    );
  `)
    await ensureColumns(db)
    _conn = db
    return db
}