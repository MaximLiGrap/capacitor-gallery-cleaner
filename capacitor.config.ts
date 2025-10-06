// capacitor.config.ts
import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
    appId: 'com.example.gallerycleaner',
    appName: 'Gallery Cleaner',
    webDir: 'dist',
    server: {
        // чтобы WebView грузил локально по https-схеме (рекомендация капа)
        androidScheme: 'https'
    },
    plugins: {
        // чтобы убрать сплэш на старте
        SplashScreen: { launchShowDuration: 0 }
    },
    android: {
        useLegacyBridge: true
    }
}

export default config
