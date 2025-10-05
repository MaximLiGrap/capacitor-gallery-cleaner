import { registerPlugin } from '@capacitor/core'

export type MediaItem = {
    id: string
    uri: string
    mime: string
    width: number
    height: number
    size: number
    dateTaken: number
    dateModified?: number
    duration?: number
    bucket: string
    relPath?: string
}

type HashItem = { uri: string; dhash64: string; sharpness: number }

export interface GalleryCleanerPlugin {
    checkPermissions(): Promise<{ granted: boolean }>
    requestPermissions(): Promise<{ granted: boolean }>
    listMediaPage(params: { type: 'images' | 'videos'; pageSize?: number; offset?: number }):
        Promise<{ items: MediaItem[] }>
    getThumbnail(params: { uri: string; width?: number; height?: number }): Promise<{ dataUrl: string }>
    hashAndMetrics(params: { uris: string[] }): Promise<{ items: HashItem[] }>
    requestDelete(params: { uris: string[]; trash?: boolean }): Promise<{ status: string }>
}

export const GalleryCleaner = registerPlugin<GalleryCleanerPlugin>('GalleryCleaner')