package com.xpensetracker

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.android.play.core.appupdate.AppUpdateInfo
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallState
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability

class InAppUpdateModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  companion object {
    const val NAME = "InAppUpdateModule"
    private const val REQ_CODE_FLEXIBLE = 51042
    private const val REQ_CODE_IMMEDIATE = 51043
    private const val EVENT_STATE_CHANGED = "InAppUpdateStateChanged"
  }

  private val appUpdateManager: AppUpdateManager by lazy {
    AppUpdateManagerFactory.create(reactContext.applicationContext)
  }

  private var listenerRegistered = false
  private var activeFlowPromise: Promise? = null

  private val installStateListener = InstallStateUpdatedListener { state: InstallState ->
    val payload = Arguments.createMap().apply {
      putString("status", mapInstallStatus(state.installStatus()))
      putDouble("bytesDownloaded", state.bytesDownloaded().toDouble())
      putDouble("totalBytesToDownload", state.totalBytesToDownload().toDouble())
      putInt("installErrorCode", state.installErrorCode())
    }
    emitEvent(payload)

    val status = state.installStatus()
    if (status == InstallStatus.INSTALLED || status == InstallStatus.FAILED || status == InstallStatus.CANCELED) {
      unregisterInstallListenerInternal()
    }
  }

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = NAME

  @ReactMethod
  fun addListener(eventName: String) {
    // Required by React Native NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required by React Native NativeEventEmitter
  }

  private fun emitEvent(params: WritableMap) {
    if (!reactContext.hasActiveReactInstance()) return
    try {
      reactContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit(EVENT_STATE_CHANGED, params)
    } catch (_: Throwable) {
      // Ignore if bridge is tearing down
    }
  }

  private fun getInstallerPackage(): String? {
    return try {
      val pm = reactContext.packageManager
      val pkg = reactContext.packageName
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        pm.getInstallSourceInfo(pkg).installingPackageName
      } else {
        @Suppress("DEPRECATION")
        pm.getInstallerPackageName(pkg)
      }
    } catch (_: Throwable) {
      null
    }
  }

  private fun mapAvailability(code: Int): String = when (code) {
    UpdateAvailability.UPDATE_NOT_AVAILABLE -> "UPDATE_NOT_AVAILABLE"
    UpdateAvailability.UPDATE_AVAILABLE -> "UPDATE_AVAILABLE"
    UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS -> "IN_PROGRESS"
    else -> "UNKNOWN"
  }

  private fun mapInstallStatus(status: Int): String = when (status) {
    InstallStatus.PENDING -> "PENDING"
    InstallStatus.DOWNLOADING -> "DOWNLOADING"
    InstallStatus.DOWNLOADED -> "DOWNLOADED"
    InstallStatus.INSTALLING -> "INSTALLING"
    InstallStatus.INSTALLED -> "INSTALLED"
    InstallStatus.FAILED -> "FAILED"
    InstallStatus.CANCELED -> "CANCELED"
    else -> "UNKNOWN"
  }

  private fun canRequestApkInstallsInternal(): Boolean {
    if (BuildConfig.DISTRIBUTION_CHANNEL != "sideload") return false
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        reactContext.packageManager.canRequestPackageInstalls()
      } catch (_: Throwable) {
        false
      }
    } else {
      true
    }
  }

  private fun buildInfoMap(info: AppUpdateInfo): WritableMap {
    val installer = getInstallerPackage()
    val isPlay = installer == "com.android.vending"
    return Arguments.createMap().apply {
      putBoolean("supported", true)
      putBoolean("isPlayStoreInstalled", isPlay)
      putString("installerPackage", installer ?: "")
      putString("buildChannel", BuildConfig.DISTRIBUTION_CHANNEL)
      putBoolean("canRequestPackageInstalls", canRequestApkInstallsInternal())
      putString("availability", mapAvailability(info.updateAvailability()))
      putBoolean(
        "updateAvailable",
        info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE ||
          info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS
      )
      putInt("availableVersionCode", info.availableVersionCode())
      putBoolean("flexibleAllowed", info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE))
      putBoolean("immediateAllowed", info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE))
      putString("installStatus", mapInstallStatus(info.installStatus()))
      putDouble("bytesDownloaded", info.bytesDownloaded().toDouble())
      putDouble("totalBytesToDownload", info.totalBytesToDownload().toDouble())
      putInt("updatePriority", info.updatePriority())
      info.clientVersionStalenessDays()?.let { putInt("stalenessDays", it) } ?: putNull("stalenessDays")
    }
  }

  private fun registerInstallListenerInternal() {
    if (!listenerRegistered) {
      appUpdateManager.registerListener(installStateListener)
      listenerRegistered = true
    }
  }

  private fun unregisterInstallListenerInternal() {
    if (listenerRegistered) {
      try {
        appUpdateManager.unregisterListener(installStateListener)
      } catch (_: Throwable) {
      }
      listenerRegistered = false
    }
  }

  @ReactMethod
  fun getDistributionInfo(promise: Promise) {
    val installer = getInstallerPackage()
    val map = Arguments.createMap().apply {
      putString("installerPackage", installer ?: "")
      putBoolean("isPlayStoreInstalled", installer == "com.android.vending")
      putString("packageName", reactContext.packageName)
      putString("buildChannel", BuildConfig.DISTRIBUTION_CHANNEL)
      putBoolean("canRequestPackageInstalls", canRequestApkInstallsInternal())
    }
    promise.resolve(map)
  }

  @ReactMethod
  fun checkPlayUpdate(promise: Promise) {
    val installer = getInstallerPackage()
    val isPlay = installer == "com.android.vending"
    try {
      appUpdateManager.appUpdateInfo
        .addOnSuccessListener { info ->
          // Keep listener attached if an update is already downloading in background
          if (info.installStatus() == InstallStatus.DOWNLOADING || info.installStatus() == InstallStatus.PENDING) {
            registerInstallListenerInternal()
          }
          promise.resolve(buildInfoMap(info))
        }
        .addOnFailureListener { err ->
          val fallback = Arguments.createMap().apply {
            putBoolean("supported", false)
            putBoolean("isPlayStoreInstalled", isPlay)
            putString("installerPackage", installer ?: "")
            putString("buildChannel", BuildConfig.DISTRIBUTION_CHANNEL)
            putBoolean("canRequestPackageInstalls", canRequestApkInstallsInternal())
            putString("availability", "UNAVAILABLE")
            putBoolean("updateAvailable", false)
            putString("installStatus", "UNKNOWN")
            putString("errorMessage", err.message ?: "Google Play In-App Updates unavailable")
          }
          promise.resolve(fallback)
        }
    } catch (t: Throwable) {
      val fallback = Arguments.createMap().apply {
        putBoolean("supported", false)
        putBoolean("isPlayStoreInstalled", isPlay)
        putString("installerPackage", installer ?: "")
        putString("buildChannel", BuildConfig.DISTRIBUTION_CHANNEL)
        putBoolean("canRequestPackageInstalls", canRequestApkInstallsInternal())
        putString("availability", "UNAVAILABLE")
        putBoolean("updateAvailable", false)
        putString("installStatus", "UNKNOWN")
        putString("errorMessage", t.message ?: "Google Play In-App Updates unavailable")
      }
      promise.resolve(fallback)
    }
  }

  @ReactMethod
  fun installDownloadedApk(contentUriString: String, promise: Promise) {
    if (BuildConfig.DISTRIBUTION_CHANNEL != "sideload") {
      promise.reject(
        "UNSUPPORTED_CHANNEL",
        "Direct APK package installation is disabled on Google Play Store builds."
      )
      return
    }
    if (contentUriString.isBlank()) {
      promise.reject("INVALID_URI", "Missing downloaded APK content URI.")
      return
    }
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !canRequestApkInstallsInternal()) {
        val settingsIntent = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:${reactContext.packageName}")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val activity = reactContext.currentActivity
        if (activity != null) {
          activity.startActivity(settingsIntent)
        } else {
          reactContext.startActivity(settingsIntent)
        }
        val res = Arguments.createMap().apply {
          putString("status", "PERMISSION_REQUIRED")
        }
        promise.resolve(res)
        return
      }

      val installIntent = Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(Uri.parse(contentUriString), "application/vnd.android.package-archive")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      val activity = reactContext.currentActivity
      if (activity != null) {
        activity.startActivity(installIntent)
      } else {
        reactContext.startActivity(installIntent)
      }
      val res = Arguments.createMap().apply {
        putString("status", "LAUNCHED")
      }
      promise.resolve(res)
    } catch (t: Throwable) {
      promise.reject("INSTALL_LAUNCH_FAILED", t.message ?: "Unable to launch Android Package Installer.", t)
    }
  }

  @ReactMethod
  fun startFlexibleUpdate(promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Cannot launch update flow without an active screen.")
      return
    }
    if (activeFlowPromise != null) {
      promise.reject("UPDATE_IN_PROGRESS", "An update request is already in progress.")
      return
    }
    appUpdateManager.appUpdateInfo
      .addOnSuccessListener { info ->
        if (info.installStatus() == InstallStatus.DOWNLOADED) {
          val res = Arguments.createMap().apply {
            putString("status", "DOWNLOADED")
          }
          promise.resolve(res)
          return@addOnSuccessListener
        }
        if (info.installStatus() == InstallStatus.DOWNLOADING || info.installStatus() == InstallStatus.PENDING) {
          registerInstallListenerInternal()
          val res = Arguments.createMap().apply {
            putString("status", mapInstallStatus(info.installStatus()))
          }
          promise.resolve(res)
          return@addOnSuccessListener
        }
        val canStart =
          (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE ||
            info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) &&
            info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)
        if (!canStart) {
          promise.reject("UPDATE_UNAVAILABLE", "Flexible update is not currently available from Google Play.")
          return@addOnSuccessListener
        }
        try {
          registerInstallListenerInternal()
          activeFlowPromise = promise
          val started = appUpdateManager.startUpdateFlowForResult(
            info,
            activity,
            AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build(),
            REQ_CODE_FLEXIBLE
          )
          if (!started) {
            activeFlowPromise = null
            unregisterInstallListenerInternal()
            promise.reject("FLOW_NOT_STARTED", "Google Play declined to start the flexible update flow.")
          }
        } catch (t: Throwable) {
          activeFlowPromise = null
          unregisterInstallListenerInternal()
          promise.reject("FLOW_ERROR", t.message ?: "Failed to launch flexible update.", t)
        }
      }
      .addOnFailureListener { err ->
        promise.reject("CHECK_FAILED", err.message ?: "Unable to verify Google Play update info.", err)
      }
  }

  @ReactMethod
  fun startImmediateUpdate(promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Cannot launch immediate update without an active screen.")
      return
    }
    if (activeFlowPromise != null) {
      promise.reject("UPDATE_IN_PROGRESS", "An update request is already in progress.")
      return
    }
    appUpdateManager.appUpdateInfo
      .addOnSuccessListener { info ->
        val canStart =
          (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE ||
            info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) &&
            info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)
        if (!canStart) {
          promise.reject("IMMEDIATE_UNAVAILABLE", "Immediate update is not available from Google Play.")
          return@addOnSuccessListener
        }
        try {
          activeFlowPromise = promise
          val started = appUpdateManager.startUpdateFlowForResult(
            info,
            activity,
            AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build(),
            REQ_CODE_IMMEDIATE
          )
          if (!started) {
            activeFlowPromise = null
            promise.reject("FLOW_NOT_STARTED", "Google Play declined to start the immediate update flow.")
          }
        } catch (t: Throwable) {
          activeFlowPromise = null
          promise.reject("FLOW_ERROR", t.message ?: "Failed to launch immediate update.", t)
        }
      }
      .addOnFailureListener { err ->
        promise.reject("CHECK_FAILED", err.message ?: "Unable to verify Google Play update info.", err)
      }
  }

  @ReactMethod
  fun completeFlexibleUpdate(promise: Promise) {
    appUpdateManager.appUpdateInfo
      .addOnSuccessListener { info ->
        if (info.installStatus() != InstallStatus.DOWNLOADED) {
          promise.reject("NOT_DOWNLOADED", "Update is not yet in the DOWNLOADED state.")
          return@addOnSuccessListener
        }
        appUpdateManager.completeUpdate()
          .addOnSuccessListener {
            unregisterInstallListenerInternal()
            promise.resolve(true)
          }
          .addOnFailureListener { err ->
            promise.reject("COMPLETE_FAILED", err.message ?: "Could not start update installation.", err)
          }
      }
      .addOnFailureListener { err ->
        promise.reject("CHECK_FAILED", err.message ?: "Could not verify downloaded update state.", err)
      }
  }

  @ReactMethod
  fun unregisterListener() {
    unregisterInstallListenerInternal()
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQ_CODE_FLEXIBLE && requestCode != REQ_CODE_IMMEDIATE) return
    val p = activeFlowPromise ?: return
    activeFlowPromise = null

    val result = Arguments.createMap().apply {
      when (resultCode) {
        Activity.RESULT_OK -> putString("status", "ACCEPTED")
        Activity.RESULT_CANCELED -> {
          unregisterInstallListenerInternal()
          putString("status", "CANCELED")
        }
        else -> {
          unregisterInstallListenerInternal()
          putString("status", "FAILED")
        }
      }
      putInt("resultCode", resultCode)
    }
    p.resolve(result)
  }

  override fun onNewIntent(intent: Intent) {
    // Not required
  }

  override fun invalidate() {
    unregisterInstallListenerInternal()
    reactContext.removeActivityEventListener(this)
    super.invalidate()
  }
}
