import type { MediaItem } from '@/capacitor/GalleryCleaner'
import { getDb } from './db'

function versionFor(it: MediaItem) {
    return `${it.size}-${it.dateModified || it.dateTaken || 0}`
}

export async function getKnownMetrics(items: MediaItem[]) {
    const db = await getDb()
    const uriToItem = new Map(items.map(i => [i.uri, i]))
    const uris = items.map(i => i.uri)
    const known = new Map<string, { dhash64: string; sharpness: number }>()
    const missing: string[] = []

    const CH = 500
    for (let i = 0; i < uris.length; i += CH) {
        const slice = uris.slice(i, i + CH)
        const ph = slice.map(() => '?').join(',')
        const res = await db.query(`SELECT uri, version, dhash64, sharpness FROM media_metrics WHERE uri IN (${ph})`, slice)
        const byUri = new Map((res.values || []).map(r => [r.uri, r]))
        for (const u of slice) {
            const it = uriToItem.get(u)!
            const v = versionFor(it)
            const row = byUri.get(u)
            if (row && row.version === v) known.set(u, { dhash64: row.dhash64, sharpness: row.sharpness })
            else missing.push(u)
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
    // @ts-ignore
    await db.executeSet(set)
}

export async function getKnownFaces(items: MediaItem[]) {
    const db = await getDb()
    const uriToItem = new Map(items.map(i => [i.uri, i]))
    const uris = items.map(i => i.uri)
    const known = new Map<string, { faces: number; faceScore: number }>()
    const missing: string[] = []

    const CH = 500
    for (let i = 0; i < uris.length; i += CH) {
        const slice = uris.slice(i, i + CH)
        const ph = slice.map(() => '?').join(',')
        const res = await db.query(`SELECT uri, version, faces, faceScore FROM media_metrics WHERE uri IN (${ph})`, slice)
        const byUri = new Map((res.values || []).map(r => [r.uri, r]))
        for (const u of slice) {
            const it = uriToItem.get(u)!
            const v = versionFor(it)
            const row = byUri.get(u)
            if (row && row.version === v && row.faces !== null && row.faceScore !== null) {
                known.set(u, { faces: Number(row.faces), faceScore: Number(row.faceScore) })
            } else {
                missing.push(u)
            }
        }
    }
    return { known, missing }
}

export async function saveFaceMetrics(items: { uri: string; faces: number; faceScore: number }[], lookup: Map<string, MediaItem>) {
    if (!items.length) return
    const db = await getDb()
    const set = items.map(it => ({
        statement: 'INSERT OR REPLACE INTO media_metrics (uri, version, dhash64, sharpness, faces, faceScore, updatedAt) VALUES (?,?,?,?,?,?,?)',
        values: [
            it.uri,
            versionFor(lookup.get(it.uri)!),
            // сохраняем прежние dhash/sharpness как пустые, но SQLite их перезапишет только при полном UPSERT — лучше отдельный UPDATE
            // Решение: делаем UPDATE только по новым полям
            // Поэтому ниже сделаем UPSERT через два шага:
        ]
    }))
    // Лучше: отдельные UPDATE'ы
    const stmts = items.map(it => ({
        statement: 'UPDATE media_metrics SET faces = ?, faceScore = ?, updatedAt = ? WHERE uri = ?',
        values: [it.faces, it.faceScore, Date.now(), it.uri]
    }))
    // @ts-ignore
    await db.executeSet(stmts)
}