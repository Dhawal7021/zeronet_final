/**
 * WiFi Permissions and Network Utilities
 * Handles WiFi permissions, network detection, and settings navigation
 */

import { PermissionsAndroid, Platform, Linking, NativeModules } from 'react-native';
import { NetworkInfo } from 'react-native-network-info';

/**
 * Request WiFi-related permissions
 * Note: ACCESS_WIFI_STATE and CHANGE_WIFI_STATE are normal permissions 
 * that are granted automatically. Only location is a runtime permission.
 * @returns {Promise<boolean>} true if permissions are sufficient
 */
async function requestWifiPermissions() {
    if (Platform.OS !== 'android') {
        return true;
    }

    try {
        // Only location permission is actually needed at runtime
        // ACCESS_WIFI_STATE and CHANGE_WIFI_STATE are normal permissions
        const permissionsToRequest = [
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ];

        // Add NEARBY_WIFI_DEVICES for Android 13+
        if (Platform.Version >= 33) {
            permissionsToRequest.push('android.permission.NEARBY_WIFI_DEVICES');
        }

        const result = await PermissionsAndroid.requestMultiple(permissionsToRequest);

        // Check if location permission is granted (the main one we need)
        const locationGranted = result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] ===
            PermissionsAndroid.RESULTS.GRANTED;

        // For Android 13+, NEARBY_WIFI_DEVICES is preferred but not strictly required
        // if WiFi is already working
        if (Platform.Version >= 33) {
            const nearbyGranted = result['android.permission.NEARBY_WIFI_DEVICES'] ===
                PermissionsAndroid.RESULTS.GRANTED;
            // Return true if either permission is granted
            return locationGranted || nearbyGranted;
        }

        return locationGranted;
    } catch (e) {
        console.warn('WiFi permission request failed', e);
        // Return true anyway - let the TCP connection attempt proceed
        // If there's a real permission issue, the connection will fail
        return true;
    }
}


/**
 * Check if WiFi is enabled
 * @returns {Promise<boolean>}
 */
async function isWifiEnabled() {
    try {
        // Try to get SSID - if we can, WiFi is connected
        const ssid = await NetworkInfo.getSSID();
        return ssid !== null && ssid !== 'error' && ssid !== '<unknown ssid>';
    } catch (e) {
        console.warn('Failed to check WiFi state', e);
        return false;
    }
}

/**
 * Check if connected to a WiFi network
 * @returns {Promise<boolean>}
 */
async function isConnectedToWifi() {
    try {
        const ip = await NetworkInfo.getIPV4Address();
        return ip !== null && ip !== '0.0.0.0';
    } catch (e) {
        console.warn('Failed to check WiFi connection', e);
        return false;
    }
}

/**
 * Get the WiFi gateway IP (host's IP when connected to hotspot)
 * @returns {Promise<string|null>}
 */
async function getWifiGatewayIp() {
    try {
        const gateway = await NetworkInfo.getGatewayIPAddress();
        return gateway;
    } catch (e) {
        console.warn('Failed to get gateway IP', e);
        return null;
    }
}

/**
 * Get current device's IP address on WiFi
 * @returns {Promise<string|null>}
 */
async function getDeviceIp() {
    try {
        const ip = await NetworkInfo.getIPV4Address();
        return ip;
    } catch (e) {
        console.warn('Failed to get device IP', e);
        return null;
    }
}

/**
 * Get the current WiFi SSID (network name)
 * @returns {Promise<string|null>}
 */
async function getWifiSSID() {
    try {
        const ssid = await NetworkInfo.getSSID();
        if (ssid === '<unknown ssid>' || ssid === 'error') {
            return null;
        }
        return ssid;
    } catch (e) {
        console.warn('Failed to get SSID', e);
        return null;
    }
}

/**
 * Open system WiFi settings
 */
function openWifiSettings() {
    if (Platform.OS === 'android') {
        Linking.sendIntent('android.settings.WIFI_SETTINGS').catch(() => {
            // Fallback to general settings
            Linking.openSettings();
        });
    } else {
        Linking.openURL('App-Prefs:WIFI');
    }
}

/**
 * Open system hotspot/tethering settings
 */
function openHotspotSettings() {
    if (Platform.OS === 'android') {
        // Try tethering settings first
        Linking.sendIntent('android.settings.TETHER_SETTINGS').catch(() => {
            // Fallback to wireless settings
            Linking.sendIntent('android.settings.WIRELESS_SETTINGS').catch(() => {
                Linking.openSettings();
            });
        });
    } else {
        Linking.openURL('App-Prefs:PERSONAL_HOTSPOT');
    }
}

/**
 * Check if device appears to be hosting a hotspot
 * When hosting, device typically has IP 192.168.43.1
 * @returns {Promise<boolean>}
 */
async function isLikelyHostingHotspot() {
    try {
        const ip = await getDeviceIp();
        // Common hotspot gateway IPs
        return ip === '192.168.43.1' || ip === '192.168.49.1';
    } catch (e) {
        return false;
    }
}

/**
 * Get a unique device identifier for group chat
 * @returns {string}
 */
function getDeviceId() {
    // Generate a unique ID for this session
    // In a real app, you'd want to store this persistently
    return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get device name for display
 * @returns {string}
 */
function getDeviceName() {
    // Default device name - user could customize this
    return `User_${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
}

export {
    requestWifiPermissions,
    isWifiEnabled,
    isConnectedToWifi,
    getWifiGatewayIp,
    getDeviceIp,
    getWifiSSID,
    openWifiSettings,
    openHotspotSettings,
    isLikelyHostingHotspot,
    getDeviceId,
    getDeviceName,
};
