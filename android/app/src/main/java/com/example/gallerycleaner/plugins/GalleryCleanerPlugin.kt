package com.example.gallerycleaner.plugins

import android.Manifest
import android.app.Activity
import android.app.RecoverableSecurityException
import android.content.ContentUris
import android.content.Intent
import android.graphics.*
import android.os.Build
import android.provider.MediaStore
import android.util.Base64
import android.util.Size
import com.getcapacitor.*
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.plugin.util.PermissionHelper
import org.json.JSONArray
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest

@CapacitorPlugin(
  name = "GalleryCleaner",
  permissions = [
    Permission(strings = [Manifest.permission.READ_MEDIA_IMAGES], alias = "images"),
    Permission(strings = [Manifest.permission.READ_MEDIA_VIDEO], alias = "video"),
    Permission(strings = [Manifest.permission.READ_EXTERNAL_STORAGE], alias = "readExternal")
  ]
)
class GalleryCleanerPlugin : Plugin() {

  companion object {
    private const val REQUEST_DELETE = 9911
    private const val REQUEST_TRASH = 9912
    private const val REQUEST_DELETE = 9911
    private const val REQUEST_TRASH = 9912
    private const val REQUEST_UNTRASH = 9913
  }

  private fun needPerms(): Array<String> {
    return if (Build.VERSION.SDK_INT >= 33) arrayOf("images", "video") else arrayOf("readExternal")
  }

  private fun mimeToExt(mime: String?): String {
    val m = (mime ?: "").lowercase()
    return when {
      m.contains("jpeg") || m.contains("jpg") -> "jpg"
      m.contains("png") -> "png"
      m.contains("webp") -> "webp"
      m.contains("heic") -> "heic"
      m.contains("gif") -> "gif"
      else -> "img"
    }
  }

  @PluginMethod
  fun getWebPathForUri(call: PluginCall) {
    val uriStr = call.getString("uri")
    if (uriStr == null) { call.reject("uri required"); return }
    bridge.executorService.execute {
      try {
        val uri = android.net.Uri.parse(uriStr)
        // Считаем ID/size/dateModified/mime для ключа файла
        val projection = arrayOf(
          MediaStore.MediaColumns._ID,
          MediaStore.MediaColumns.SIZE,
          MediaStore.MediaColumns.DATE_MODIFIED,
          MediaStore.MediaColumns.MIME_TYPE
        )
        var id = "0"; var size = 0L; var mod = 0L; var mime: String? = null
        context.contentResolver.query(uri, projection, null, null, null)?.use { c ->
          if (c.moveToFirst()) {
            id = c.getString(c.getColumnIndexOrThrow(MediaStore.MediaColumns._ID))
            size = c.getLong(c.getColumnIndexOrThrow(MediaStore.MediaColumns.SIZE))
            mod = c.getLong(c.getColumnIndexOrThrow(MediaStore.MediaColumns.DATE_MODIFIED))
            mime = c.getString(c.getColumnIndexOrThrow(MediaStore.MediaColumns.MIME_TYPE))
          }
        }
        val ext = mimeToExt(mime)
        val dir = File(context.cacheDir, "gc_fullres")
        if (!dir.exists()) dir.mkdirs()
        val name = "${id}_${size}_${mod}.$ext"
        val outFile = File(dir, name)
        if (!outFile.exists() || outFile.length() != size) {
          context.contentResolver.openInputStream(uri).use { input ->
            if (input == null) throw Exception("openInputStream null")
            FileOutputStream(outFile).use { out ->
              val buf = ByteArray(64 * 1024)
              while (true) {
                val r = input.read(buf)
                if (r <= 0) break
                out.write(buf, 0, r)
              }
            }
          }
        }
        val ret = JSObject().put("filePath", outFile.absolutePath)
        call.resolve(ret)
      } catch (e: Exception) {
        call.reject("fullres error: ${e.message}")
      }
    }
  }

  @PluginMethod
  fun clearFullresCache(call: PluginCall) {
    try {
      val dir = File(context.cacheDir, "gc_fullres")
      if (dir.exists() && dir.isDirectory) {
        dir.listFiles()?.forEach { it.delete() }
      }
      call.resolve(JSObject().put("status", "ok"))
    } catch (e: Exception) {
      call.reject("clear cache error: ${e.message}")
    }
  }

  @PluginMethod
  fun listMediaPage(call: PluginCall) {
    val type = call.getString("type", "images") // images | videos
    val limit = call.getInt("pageSize", 200) ?: 200
    val offset = call.getInt("offset", 0) ?: 0
    val filter = call.getString("filter", "active") // active | trash | all

    bridge.executorService.execute {
      try {
        val arr = JSArray()
        if (type == "images") {
          arr.putAll(queryImages(limit, offset, filter))
        } else {
          arr.putAll(queryVideos(limit, offset, filter))
        }
        val ret = JSObject().put("items", arr)
        call.resolve(ret)
      } catch (e: Exception) {
        call.reject("listMediaPage error: ${e.message}")
      }
    }
  }


  @PluginMethod
  fun checkPermissions(call: PluginCall) {
    val ctx = context
    val ret = JSObject()
    val granted = if (Build.VERSION.SDK_INT >= 33) {
      PermissionHelper.hasPermission(ctx, Manifest.permission.READ_MEDIA_IMAGES) &&
      PermissionHelper.hasPermission(ctx, Manifest.permission.READ_MEDIA_VIDEO)
    } else {
      PermissionHelper.hasPermission(ctx, Manifest.permission.READ_EXTERNAL_STORAGE)
    }
    ret.put("granted", granted)
    call.resolve(ret)
  }

  @PluginMethod
  fun requestPermissions(call: PluginCall) {
    requestPermissionForAliases(needPerms(), call, "onPermsResult")
  }

  @PermissionCallback
  private fun onPermsResult(call: PluginCall) {
    checkPermissions(call)
  }

  @PluginMethod
  fun listMediaPage(call: PluginCall) {
    val type = call.getString("type", "images") // images | videos
    val limit = call.getInt("pageSize", 200) ?: 200
    val offset = call.getInt("offset", 0) ?: 0

    bridge.executorService.execute {
      val arr = JSArray()
      if (type == "images") {
        arr.putAll(queryImages(limit, offset))
      } else {
        arr.putAll(queryVideos(limit, offset))
      }
      val ret = JSObject()
      ret.put("items", arr)
      call.resolve(ret)
    }
  }

    private fun queryImages(limit: Int, offset: Int, filter: String): JSONArray {
      val projection = mutableListOf(
        MediaStore.Images.Media._ID,
        MediaStore.Images.Media.MIME_TYPE,
        MediaStore.Images.Media.WIDTH,
        MediaStore.Images.Media.HEIGHT,
        MediaStore.Images.Media.SIZE,
        MediaStore.Images.Media.DATE_TAKEN,
        MediaStore.Images.Media.DATE_MODIFIED,
        MediaStore.Images.Media.BUCKET_DISPLAY_NAME,
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
          MediaStore.Images.Media.RELATIVE_PATH
        else
          MediaStore.Images.Media.DATA
      )
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        projection.add(MediaStore.MediaColumns.IS_TRASHED)
        projection.add(MediaStore.MediaColumns.DATE_EXPIRES)
      }

      val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
        MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
      else MediaStore.Images.Media.EXTERNAL_CONTENT_URI

      val (selection, selectionArgs) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        when (filter) {
          "active" -> Pair("${MediaStore.MediaColumns.IS_TRASHED}=0", null)
          "trash"  -> Pair("${MediaStore.MediaColumns.IS_TRASHED}=1", null)
          else     -> Pair(null, null)
        }
      } else {
        // На API<30 корзины нет — при запросе trash вернем пусто
        if (filter == "trash") return JSONArray()
        Pair(null, null)
      }

      val sortOrder = "${MediaStore.Images.Media.DATE_TAKEN} DESC LIMIT $limit OFFSET $offset"
      val cursor = context.contentResolver.query(collection, projection.toTypedArray(), selection, selectionArgs, sortOrder)

      val arr = JSONArray()
      cursor?.use {
        val idCol = it.getColumnIndexOrThrow(MediaStore.Images.Media._ID)
        val mimeCol = it.getColumnIndexOrThrow(MediaStore.Images.Media.MIME_TYPE)
        val wCol = it.getColumnIndexOrThrow(MediaStore.Images.Media.WIDTH)
        val hCol = it.getColumnIndexOrThrow(MediaStore.Images.Media.HEIGHT)
        val sizeCol = it.getColumnIndexOrThrow(MediaStore.Images.Media.SIZE)
        val dateCol = it.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_TAKEN)
        val modCol = it.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_MODIFIED)
        val bucketCol = it.getColumnIndexOrThrow(MediaStore.Images.Media.BUCKET_DISPLAY_NAME)
        val relCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
          it.getColumnIndexOrThrow(MediaStore.Images.Media.RELATIVE_PATH) else
          it.getColumnIndexOrThrow(MediaStore.Images.Media.DATA)
        val trashCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) it.getColumnIndex(MediaStore.MediaColumns.IS_TRASHED) else -1
        val expCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) it.getColumnIndex(MediaStore.MediaColumns.DATE_EXPIRES) else -1

        while (it.moveToNext()) {
          val id = it.getLong(idCol)
          val uri = ContentUris.withAppendedId(collection, id)
          val o = JSObject()
          o.put("id", id.toString())
          o.put("uri", uri.toString())
          o.put("mime", it.getString(mimeCol))
          o.put("width", it.getInt(wCol))
          o.put("height", it.getInt(hCol))
          o.put("size", it.getLong(sizeCol))
          o.put("dateTaken", it.getLong(dateCol))
          o.put("dateModified", it.getLong(modCol) * 1000) // sec -> ms
          o.put("bucket", it.getString(bucketCol) ?: "")
          o.put("relPath", it.getString(relCol) ?: "")
          if (trashCol != -1) o.put("isTrashed", it.getInt(trashCol) == 1)
          if (expCol != -1) o.put("dateExpires", it.getLong(expCol)) // ms
          arr.put(o)
        }
      }
      return arr
    }

  private fun queryVideos(limit: Int, offset: Int, filter: String): JSONArray {
    val projection = mutableListOf(
      MediaStore.Video.Media._ID,
      MediaStore.Video.Media.MIME_TYPE,
      MediaStore.Video.Media.WIDTH,
      MediaStore.Video.Media.HEIGHT,
      MediaStore.Video.Media.SIZE,
      MediaStore.Video.Media.DATE_TAKEN,
      MediaStore.Video.Media.DATE_MODIFIED,
      MediaStore.Video.Media.DURATION,
      MediaStore.Video.Media.BUCKET_DISPLAY_NAME,
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
        MediaStore.Video.Media.RELATIVE_PATH
      else
        MediaStore.Video.Media.DATA
    )
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      projection.add(MediaStore.MediaColumns.IS_TRASHED)
      projection.add(MediaStore.MediaColumns.DATE_EXPIRES)
    }

    val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
      MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
    else MediaStore.Video.Media.EXTERNAL_CONTENT_URI

    val (selection, selectionArgs) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      when (filter) {
        "active" -> Pair("${MediaStore.MediaColumns.IS_TRASHED}=0", null)
        "trash"  -> Pair("${MediaStore.MediaColumns.IS_TRASHED}=1", null)
        else     -> Pair(null, null)
      }
    } else {
      if (filter == "trash") return JSONArray()
      Pair(null, null)
    }

    val sortOrder = "${MediaStore.Video.Media.DATE_TAKEN} DESC LIMIT $limit OFFSET $offset"
    val cursor = context.contentResolver.query(collection, projection.toTypedArray(), selection, selectionArgs, sortOrder)

    val arr = JSONArray()
    cursor?.use {
      val idCol = it.getColumnIndexOrThrow(MediaStore.Video.Media._ID)
      val mimeCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.MIME_TYPE)
      val wCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.WIDTH)
      val hCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.HEIGHT)
      val sizeCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.SIZE)
      val dateCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_TAKEN)
      val modCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_MODIFIED)
      val durCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION)
      val bucketCol = it.getColumnIndexOrThrow(MediaStore.Video.Media.BUCKET_DISPLAY_NAME)
      val relCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
        it.getColumnIndexOrThrow(MediaStore.Video.Media.RELATIVE_PATH) else
        it.getColumnIndexOrThrow(MediaStore.Video.Media.DATA)
      val trashCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) it.getColumnIndex(MediaStore.MediaColumns.IS_TRASHED) else -1
      val expCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) it.getColumnIndex(MediaStore.MediaColumns.DATE_EXPIRES) else -1

      while (it.moveToNext()) {
        val id = it.getLong(idCol)
        val uri = ContentUris.withAppendedId(collection, id)
        val o = JSObject()
        o.put("id", id.toString())
        o.put("uri", uri.toString())
        o.put("mime", it.getString(mimeCol))
        o.put("width", it.getInt(wCol))
        o.put("height", it.getInt(hCol))
        o.put("size", it.getLong(sizeCol))
        o.put("dateTaken", it.getLong(dateCol))
        o.put("dateModified", it.getLong(modCol) * 1000)
        o.put("duration", it.getLong(durCol))
        o.put("bucket", it.getString(bucketCol) ?: "")
        o.put("relPath", it.getString(relCol) ?: "")
        if (trashCol != -1) o.put("isTrashed", it.getInt(trashCol) == 1)
        if (expCol != -1) o.put("dateExpires", it.getLong(expCol))
        arr.put(o)
      }
    }
    return arr
  }

  @PluginMethod
  fun requestUntrash(call: PluginCall) {
    val urisArr = call.getArray("uris")
    if (urisArr == null || urisArr.length() == 0) {
      call.reject("uris[] required")
      return
    }
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
      call.reject("not_supported")
      return
    }
    val uris = ArrayList<android.net.Uri>()
    for (i in 0 until urisArr.length()) {
      uris.add(android.net.Uri.parse(urisArr.getString(i)))
    }
    try {
      val pi = MediaStore.createTrashRequest(context.contentResolver, uris, false) // false = восстановить
      saveCall(call)
      bridge.activity?.startIntentSenderForResult(
        pi.intentSender, REQUEST_UNTRASH, null, 0, 0, 0, null
      )
    } catch (e: Exception) {
      call.reject("untrash error: ${e.message}")
    }
  }

  override fun handleOnActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    super.handleOnActivityResult(requestCode, resultCode, data)
    val call = savedCall ?: return
    if (requestCode == REQUEST_DELETE || requestCode == REQUEST_TRASH || requestCode == REQUEST_UNTRASH) {
      if (resultCode == Activity.RESULT_OK) {
        call.resolve(JSObject().put("status", "ok"))
      } else {
        call.reject("user_cancelled")
      }
      freeSavedCall()
    }
  }

  @PluginMethod
  fun getThumbnail(call: PluginCall) {
    val uriStr = call.getString("uri")
    val w = call.getInt("width", 256) ?: 256
    val h = call.getInt("height", 256) ?: 256
    if (uriStr == null) {
      call.reject("uri is required")
      return
    }
    val uri = android.net.Uri.parse(uriStr)

    bridge.executorService.execute {
      try {
        val dataUrl = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val bmp = context.contentResolver.loadThumbnail(uri, Size(w, h), null)
          toDataUrl(bmp, 80)
        } else {
          val bmp = decodeScaledBitmap(uri, w, h)
          toDataUrl(bmp, 80)
        }
        val ret = JSObject()
        ret.put("dataUrl", dataUrl)
        call.resolve(ret)
      } catch (e: Exception) {
        call.reject("thumbnail error: ${e.message}")
      }
    }
  }

  @PluginMethod
  fun hashAndMetrics(call: PluginCall) {
    val uris = call.getArray("uris")
    if (uris == null) { call.reject("uris[] required"); return }
    bridge.executorService.execute {
      try {
        val results = JSArray()
        for (i in 0 until uris.length()) {
          val u = android.net.Uri.parse(uris.getString(i))
          val bmp = decodeScaledBitmap(u, 128, 128)
          val dhash = computeDHash64(bmp)
          val sharp = varianceOfLaplacian(bmp)
          val obj = JSObject()
          obj.put("uri", u.toString())
          obj.put("dhash64", java.lang.Long.toUnsignedString(dhash))
          obj.put("sharpness", sharp)
          results.put(obj)
        }
        val ret = JSObject()
        ret.put("items", results)
        call.resolve(ret)
      } catch (e: Exception) {
        call.reject("hash error: ${e.message}")
      }
    }
  }

  @PluginMethod
  fun requestDelete(call: PluginCall) {
    val urisArr = call.getArray("uris")
    val toTrash = call.getBoolean("trash", true) == true
    if (urisArr == null || urisArr.length() == 0) {
      call.reject("uris[] required")
      return
    }
    val uris = ArrayList<android.net.Uri>()
    for (i in 0 until urisArr.length()) {
      uris.add(android.net.Uri.parse(urisArr.getString(i)))
    }

    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val pi = if (toTrash) {
          MediaStore.createTrashRequest(context.contentResolver, uris, true)
        } else {
          MediaStore.createDeleteRequest(context.contentResolver, uris)
        }
        saveCall(call)
        bridge.activity?.startIntentSenderForResult(
          pi.intentSender, if (toTrash) REQUEST_TRASH else REQUEST_DELETE, null, 0, 0, 0, null
        )
      } else {
        try {
          for (u in uris) context.contentResolver.delete(u, null, null)
          call.resolve(JSObject().put("status", "deleted"))
        } catch (e: RecoverableSecurityException) {
          saveCall(call)
          bridge.activity?.startIntentSenderForResult(
            e.userAction.actionIntent.intentSender, REQUEST_DELETE, null, 0, 0, 0, null
          )
        }
      }
    } catch (e: Exception) {
      call.reject("delete error: ${e.message}")
    }
  }

  override fun handleOnActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    super.handleOnActivityResult(requestCode, resultCode, data)
    val call = savedCall ?: return
    if (requestCode == REQUEST_DELETE || requestCode == REQUEST_TRASH) {
      if (resultCode == Activity.RESULT_OK) {
        call.resolve(JSObject().put("status", "ok"))
      } else {
        call.reject("user_cancelled")
      }
      freeSavedCall()
    }
  }

  // Utils

  private fun toDataUrl(bmp: Bitmap, quality: Int): String {
    val baos = ByteArrayOutputStream()
    bmp.compress(Bitmap.CompressFormat.JPEG, quality, baos)
    return "data:image/jpeg;base64," + Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
  }

  private fun decodeScaledBitmap(uri: android.net.Uri, targetW: Int, targetH: Int): Bitmap {
    val opts = BitmapFactory.Options()
    opts.inJustDecodeBounds = true
    context.contentResolver.openInputStream(uri).use { stream: InputStream? ->
      BitmapFactory.decodeStream(stream, null, opts)
    }
    var inSample = 1
    while (opts.outWidth / inSample > targetW * 2 || opts.outHeight / inSample > targetH * 2) {
      inSample *= 2
    }
    val opts2 = BitmapFactory.Options()
    opts2.inSampleSize = inSample
    return context.contentResolver.openInputStream(uri).use { stream: InputStream? ->
      BitmapFactory.decodeStream(stream, null, opts2)!!
    }
  }

  private fun luminance(c: Int): Int {
    return (0.299 * Color.red(c) + 0.587 * Color.green(c) + 0.114 * Color.blue(c)).toInt()
  }

  private fun computeDHash64(src: Bitmap): Long {
    val scaled = Bitmap.createScaledBitmap(src, 9, 8, true)
    var hash = 0L
    var bit = 0
    for (y in 0 until 8) {
      for (x in 0 until 8) {
        val l = luminance(scaled.getPixel(x, y))
        val r = luminance(scaled.getPixel(x + 1, y))
        if (l > r) hash = hash or (1L shl bit)
        bit++
      }
    }
    return hash
  }

  private fun varianceOfLaplacian(src: Bitmap): Double {
    val bmp = Bitmap.createScaledBitmap(src, 64, 64, true)
    val w = bmp.width; val h = bmp.height
    val px = IntArray(w * h)
    bmp.getPixels(px, 0, w, 0, 0, w, h)
    val g = DoubleArray(w * h)
    for (i in px.indices) {
      g[i] = 0.299 * Color.red(px[i]) + 0.587 * Color.green(px[i]) + 0.114 * Color.blue(px[i])
    }
    var sum = 0.0; var sum2 = 0.0; var n = 0
    for (y in 1 until h - 1) {
      for (x in 1 until w - 1) {
        val i = y * w + x
        val lap = -4 * g[i] + g[i - 1] + g[i + 1] + g[i - w] + g[i + w]
        sum += lap; sum2 += lap * lap; n++
      }
    }
    val mean = sum / n
    return sum2 / n - mean * mean
  }
}