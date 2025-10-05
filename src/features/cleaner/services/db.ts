import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite'

let _conn: SQLiteDBConnection | null = null
const sqlite = new SQLiteConnection(CapacitorSQLite)

export async function getDb() {
    if (_conn) return _conn
    const db = await sqlite.createConnection('gallery_cleaner', false, 'no-encryption', 1, false)
    await db.open()
    await db.execute(`
    CREATE TABLE IF NOT EXISTS media_metrics (
      uri TEXT PRIMARY KEY,
      version TEXT NOT NULL,    -- fingerprint: size-dateModified/dateTaken
      dhash64 TEXT NOT NULL,
      sharpness REAL NOT NULL,
      updatedAt INTEGER NOT NULL
    );
  `)
    _conn = db
    return db
}