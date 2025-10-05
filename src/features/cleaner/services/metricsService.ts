import type { MediaItem } from '@/capacitor/GalleryCleaner'
import { getDb } from './db'

function versionFor(it: MediaItem) {
    const v = `${it.size}-${it.dateModified || it.dateTaken || 0}`
    return v
}

export async function getKnownMetrics(items: MediaItem[]) {
    const db = await getDb()
    const uriToItem = new Map(items.map(i => [i.uri, i]))
    const uris = items.map(i => i.uri)
    const known = new Map<string, { dhash64: string; sharpness: number }>()
    const missing: string[] = []

    // разбиваем на чанки, чтобы не делать слишком длинный IN (...)
    const CH = 500
    for (let i = 0; i < uris.length; i += CH) {
        const slice = uris.slice(i, i + CH)
        const ph = slice.map(() => '?').join(',')
        const res = await db.query(`SELECT uri, version, dhash64, sharpness FROM media_metrics WHERE uri IN (${ph})`, slice)
        const rows: any[] = res.values || []
        const byUri = new Map(rows.map(r => [r.uri, r]))
        for (const u of slice) {
            const it = uriToItem.get(u)!
            const v = versionFor(it)
            const row = byUri.get(u)
            if (row && row.version === v) {
                known.set(u, { dhash64: row.dhash64, sharpness: row.sharpness })
            } else {
                missing.push(u)
            }
        }
    }
    return { known, missing }
}

export async function saveMetrics(items: { uri: string; dhash64: string; sharpness: number }[], lookup: Map<string, MediaItem>) {
    if (!items.length) return
    const db = await getDb()
    const set = items.map(it => ({
        statement: 'INSERT OR REPLACE INTO media_metrics (uri, version, dhash64, sharpness, updatedAt) VALUES (?,?,?,?,?)',
        values: [it.uri, versionFor(lookup.get(it.uri)!), it.dhash64, it.sharpness, Date.now()]
    }))
    // @ts-ignore executeSet типизируется как any[]
    await db.executeSet(set)
}