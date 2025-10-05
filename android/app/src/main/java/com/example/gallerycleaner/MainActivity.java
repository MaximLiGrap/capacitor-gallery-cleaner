package com.example.gallerycleaner

import android.os.Bundle
import com.getcapacitor.BridgeActivity
import com.example.gallerycleaner.plugins.GalleryCleanerPlugin

class MainActivity : BridgeActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    registerPlugin(GalleryCleanerPlugin::class.java)
  }
}
