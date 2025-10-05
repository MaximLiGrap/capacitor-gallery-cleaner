package com.example.gallerycleaner;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.example.gallerycleaner.plugins.GalleryCleanerPlugin;

public class MainActivity extends BridgeActivity {
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    registerPlugin(GalleryCleanerPlugin.class);
  }
}