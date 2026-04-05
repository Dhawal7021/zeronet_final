package com.zeronet.chatplay

import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.content.Intent
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class BluetoothDiscoverableModule(reactContext: ReactApplicationContext) : 
    ReactContextBaseJavaModule(reactContext), ActivityEventListener {

    private var mPromise: Promise? = null

    companion object {
        const val REQUEST_DISCOVERABLE_BT = 1001
        const val DISCOVERABLE_DURATION = 300 // 5 minutes
    }

    init {
        reactContext.addActivityEventListener(this)
    }

    override fun getName(): String = "BluetoothDiscoverable"

    /**
     * Request to make the device discoverable to other Bluetooth devices
     * This triggers an Android system dialog asking the user for permission
     */
    @ReactMethod
    fun requestDiscoverable(durationSeconds: Int, promise: Promise) {
        val activity = currentActivity
        
        if (activity == null) {
            promise.reject("ACTIVITY_NULL", "Activity is null")
            return
        }

        val bluetoothAdapter = BluetoothAdapter.getDefaultAdapter()
        if (bluetoothAdapter == null) {
            promise.reject("BT_NOT_AVAILABLE", "Bluetooth is not available on this device")
            return
        }

        if (!bluetoothAdapter.isEnabled) {
            promise.reject("BT_DISABLED", "Bluetooth is not enabled")
            return
        }

        // Check if already discoverable
        if (bluetoothAdapter.scanMode == BluetoothAdapter.SCAN_MODE_CONNECTABLE_DISCOVERABLE) {
            promise.resolve(true)
            return
        }

        mPromise = promise

        try {
            val discoverableIntent = Intent(BluetoothAdapter.ACTION_REQUEST_DISCOVERABLE)
            discoverableIntent.putExtra(
                BluetoothAdapter.EXTRA_DISCOVERABLE_DURATION, 
                if (durationSeconds > 0) durationSeconds else DISCOVERABLE_DURATION
            )
            activity.startActivityForResult(discoverableIntent, REQUEST_DISCOVERABLE_BT)
        } catch (e: Exception) {
            mPromise = null
            promise.reject("REQUEST_FAILED", "Failed to request discoverability: ${e.message}")
        }
    }

    /**
     * Check if the device is currently discoverable
     */
    @ReactMethod
    fun isDiscoverable(promise: Promise) {
        try {
            val bluetoothAdapter = BluetoothAdapter.getDefaultAdapter()
            if (bluetoothAdapter == null) {
                promise.resolve(false)
                return
            }
            val isDiscoverable = bluetoothAdapter.scanMode == BluetoothAdapter.SCAN_MODE_CONNECTABLE_DISCOVERABLE
            promise.resolve(isDiscoverable)
        } catch (e: Exception) {
            promise.reject("CHECK_FAILED", "Failed to check discoverability: ${e.message}")
        }
    }

    override fun onActivityResult(activity: Activity?, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == REQUEST_DISCOVERABLE_BT) {
            mPromise?.let { promise ->
                if (resultCode == Activity.RESULT_CANCELED) {
                    // User denied discoverability
                    promise.resolve(false)
                } else {
                    // resultCode contains the duration for which the device is discoverable
                    promise.resolve(true)
                }
                mPromise = null
            }
        }
    }

    override fun onNewIntent(intent: Intent?) {
        // Not needed for this module
    }
}
