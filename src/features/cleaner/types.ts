import type { MediaItem } from '@/capacitor/GalleryCleaner.ts'

export type BlurryItem = { uri: string; sharpness: number }
export type DuplicateGroup = string[] // массив uri
export type Uri = string

export type ScanState = {
    ready: boolean
    scanning: boolean
    progress: number
    items: MediaItem[]
    dupGroups: DuplicateGroup[]
    blurry: BlurryItem[]
    bigVideos: MediaItem[]
    sharpByUri: Map<Uri, number>
}