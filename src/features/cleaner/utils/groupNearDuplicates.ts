export function popcount64(x: bigint): number {
    let c = 0n
    while (x) { x &= x - 1n; c++ }
    return Number(c)
}
export function hamming(a: bigint, b: bigint): number {
    return popcount64(a ^ b)
}

// Группируем по dHash с грубой индексацией по префиксу
export function groupNearDuplicates(
    items: { uri: string; dhash64: string }[],
    maxDist = 8
): string[][] {
    const buckets = new Map<string, { uri: string; hash: bigint }[]>()
    for (const it of items) {
        const hash = BigInt(it.dhash64)
        const key = (hash >> 48n).toString() // префикс 16 бит
        const arr = buckets.get(key) || []
        arr.push({ uri: it.uri, hash })
        buckets.set(key, arr)
    }
    const groups: string[][] = []
    for (const arr of buckets.values()) {
        const used = new Set<string>()
        for (let i = 0; i < arr.length; i++) {
            if (used.has(arr[i].uri)) continue
            const g = [arr[i].uri]; used.add(arr[i].uri)
            for (let j = i + 1; j < arr.length; j++) {
                if (used.has(arr[j].uri)) continue
                if (hamming(arr[i].hash, arr[j].hash) <= maxDist) {
                    g.push(arr[j].uri); used.add(arr[j].uri)
                }
            }
            if (g.length > 1) groups.push(g)
        }
    }
    return groups
}