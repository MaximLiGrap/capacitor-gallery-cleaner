import { registerPlugin } from '@capacitor/core'
export type FaceItem = { uri: string; faces: number; faceScore: number }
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
    isTrashed?: boolean
    dateExpires?: number
}

export type HashItem = { uri: string; dhash64: string; sharpness: number }

export interface GalleryCleanerPlugin {
    checkPermissions(): Promise<{ granted: boolean }>
    requestPermissions(): Promise<{ granted: boolean }>
    listMediaPage(params: {
        type: 'images' | 'videos'
        pageSize?: number
        offset?: number
        filter?: 'active' | 'trash' | 'all'
    }): Promise<{ items: MediaItem[] }>
    getThumbnail(params: { uri: string; width?: number; height?: number }): Promise<{ dataUrl: string }>
    hashAndMetrics(params: { uris: string[] }): Promise<{ items: HashItem[] }>
    requestDelete(params: { uris: string[]; trash?: boolean }): Promise<{ status: string }>
    requestUntrash(params: { uris: string[] }): Promise<{ status: string }>
    getWebPathForUri(params: { uri: string }): Promise<{ filePath: string }>
    clearFullresCache(): Promise<{ status: string }>
    setFullresCacheLimits(params: { maxBytesMb?: number; maxFiles?: number }): Promise<{ status: string }>
    getFullresCacheInfo(): Promise<{ dir: string; files: number; totalBytes: number; limitBytes: number; limitFiles: number }>
    faceMetrics(params: { uris: string[] }): Promise<{ items: FaceItem[] }>

}

export const GalleryCleaner = registerPlugin<GalleryCleanerPlugin>('GalleryCleaner')