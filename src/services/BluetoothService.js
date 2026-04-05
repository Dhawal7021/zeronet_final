import { PermissionsAndroid, Platform, NativeModules } from 'react-native';
import RNBluetoothClassic, {
  BluetoothEventType,
} from 'react-native-bluetooth-classic';
import { parseMessage, serializeMessage } from '../utils/MessageProtocol';

const ANDROID_12_PERMISSIONS = [
  PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
  PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
  PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
];

const ANDROID_LEGACY_PERMISSIONS = [
  PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
];

async function requestAndroidPermissions() {
  if (Platform.OS !== 'android') {
    return true;
  }

  try {
    // Check Android SDK version
    // Platform.Version is '33' (string) or 33 (number)
    const sdkVersion = parseInt(String(Platform.Version), 10);

    let permissionsToRequest = [];

    if (sdkVersion >= 31) {
      // Android 12+ (S)
      // We removed neverForLocation to fix scanning filtering issues, so we NOW NEED FINE_LOCATION
      permissionsToRequest = [
        ...ANDROID_12_PERMISSIONS,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ];
    } else {
      // Android 11 and below
      // Need FINE_LOCATION for scanning
      permissionsToRequest = ANDROID_LEGACY_PERMISSIONS;
    }

    const result = await PermissionsAndroid.requestMultiple(permissionsToRequest);

    // Check if critical permissions are granted
    const allGranted = permissionsToRequest.every(
      perm => result[perm] === PermissionsAndroid.RESULTS.GRANTED,
    );

    // If on Android 12+, we might get 'never_ask_again' for some, but typically if manifest is right it works.
    // Log failures
    if (!allGranted) {
      console.warn('Some permissions denied:', result);
    }

    return allGranted;
  } catch (e) {
    console.warn('Bluetooth permission request failed', e);
    return false;
  }
}

class BluetoothService {
  constructor() {
    this.connectedDevice = null;
    this.dataSubscription = null;
    this.connectionSubscriptions = [];
    this.isHosting = false;
    this.hostingPromise = null;
    this.onConnectionCallback = null;
    this.messageHandlers = {
      chat: null,
      tictactoe: null,
      rps: null,
      ludo: null,
      system: null,
    };
  }

  async ensurePermissions() {
    const granted = await requestAndroidPermissions();
    if (!granted) {
      throw new Error('Bluetooth permissions denied');
    }
  }

  async ensureEnabled() {
    const enabled = await RNBluetoothClassic.isBluetoothEnabled();
    if (enabled) {
      return true;
    }

    // Triggers system dialog; app must not toggle Bluetooth directly.
    const requested = await RNBluetoothClassic.requestBluetoothEnabled();
    if (!requested) {
      throw new Error('Bluetooth enable request was cancelled');
    }
    return true;
  }

  /**
   * Request to make the device discoverable to other Bluetooth devices
   * This shows an Android system dialog asking for permission
   * @param {number} durationSeconds - How long to be discoverable (default 300 = 5 min)
   * @returns {Promise<boolean>} - true if user accepted, false if denied
   */
  async requestDiscoverable(durationSeconds = 300) {
    if (Platform.OS !== 'android') {
      return true; // iOS handles this differently
    }

    try {
      const { BluetoothDiscoverable } = NativeModules;
      if (!BluetoothDiscoverable) {
        console.warn('BluetoothDiscoverable native module not available');
        return false;
      }

      const result = await BluetoothDiscoverable.requestDiscoverable(durationSeconds);
      return result;
    } catch (e) {
      console.warn('Failed to request discoverability:', e);
      return false;
    }
  }

  /**
   * Check if the device is currently discoverable
   * @returns {Promise<boolean>}
   */
  async isDiscoverable() {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      const { BluetoothDiscoverable } = NativeModules;
      if (!BluetoothDiscoverable) {
        return false;
      }

      return await BluetoothDiscoverable.isDiscoverable();
    } catch (e) {
      console.warn('Failed to check discoverability:', e);
      return false;
    }
  }

  async getBondedDevices() {
    await this.ensurePermissions();
    await this.ensureEnabled();

    try {
      const devices = await RNBluetoothClassic.getBondedDevices();
      return devices || [];
    } catch (e) {
      console.warn('Failed to get bonded devices', e);
      return [];
    }
  }

  async scanDevices() {
    await this.ensurePermissions();
    await this.ensureEnabled();

    try {
      // Cancel any ongoing discovery to ensure a fresh scan
      try {
        await RNBluetoothClassic.cancelDiscovery();
      } catch (ignored) { }

      // Start new discovery
      // Note: This returns a Promise that resolves when discovery completes (usually ~12s)
      const devices = await RNBluetoothClassic.startDiscovery();
      return devices || [];
    } catch (e) {
      console.warn('Bluetooth discovery failed', e);
      throw e;
    }
  }

  async startHosting(onData) {
    await this.ensurePermissions();
    await this.ensureEnabled();

    // Double-check hosting state
    if (this.isHosting || this.hostingPromise) {
      // Try to cancel any existing hosting
      try {
        await this.stopHosting();
      } catch (e) {
        console.warn('Failed to stop existing hosting', e);
      }
      throw new Error('Already hosting. Please wait or stop hosting first.');
    }

    if (this.connectedDevice) {
      throw new Error('Already connected. Disconnect first.');
    }

    try {
      this.isHosting = true;
      this.onConnectionCallback = onData;

      // IMPORTANT: Request discoverability so other devices can find us during scan
      // This shows an Android system dialog asking the user to make device visible
      const discoverable = await this.requestDiscoverable(300); // 5 minutes
      if (!discoverable) {
        console.warn('User denied discoverability - device may not be found by scans');
        // Continue anyway - devices that are already paired can still connect
      }

      // Start accepting connections - this will wait until a client connects
      // Use UTF-8 encoding for emojis and special characters
      this.hostingPromise = RNBluetoothClassic.accept({
        delimiter: '\n',
        charset: 'UTF-8',
      });

      // Wait for connection - this promise resolves when client connects
      const device = await this.hostingPromise;

      if (!device || (!device.address && !device.id)) {
        throw new Error('Invalid device received from accept()');
      }

      // Connection established - wait a bit for socket to stabilize
      await new Promise(resolve => setTimeout(resolve, 500));

      this.connectedDevice = device;
      this.isHosting = false;
      this.hostingPromise = null;

      // Set up connection listeners first
      this._setupConnectionListeners();

      // Set up data listener AFTER connection is stable - use device-specific listener
      if (this.dataSubscription) {
        this.dataSubscription.remove();
        this.dataSubscription = null;
      }

      // Always set up data listener, even if onData callback not provided
      // This ensures message protocol routing works
      if (device.address) {
        try {
          // Use device-specific read listener
          this.dataSubscription = RNBluetoothClassic.onDeviceRead(
            device.address,
            data => {
              try {
                if (data && data.data) {
                  const rawData = String(data.data || '');
                  // Process through message protocol FIRST (this routes to registered handlers)
                  this._processIncomingData(rawData);
                  // Also call legacy callback for backward compatibility
                  if (typeof onData === 'function') {
                    onData(rawData);
                  }
                }
              } catch (e) {
                console.error('Error in onDeviceRead callback', e);
              }
            },
          );
        } catch (e) {
          console.warn('Failed to set up data listener', e);
        }
      }

      return device;
    } catch (e) {
      this.isHosting = false;
      this.hostingPromise = null;
      this.onConnectionCallback = null;
      const errorMsg = e?.message || String(e) || 'Bluetooth hosting failed';
      console.error('Bluetooth hosting failed:', errorMsg, e);
      throw new Error(errorMsg);
    }
  }

  async stopHosting() {
    if (!this.isHosting && !this.hostingPromise) {
      return;
    }

    try {
      if (this.hostingPromise) {
        await RNBluetoothClassic.cancelAccept();
      }
    } catch (e) {
      console.warn('Failed to cancel hosting', e);
    }

    this.isHosting = false;
    this.hostingPromise = null;
    this.onConnectionCallback = null;
  }

  async connectToDevice(deviceId, onData) {
    await this.ensurePermissions();
    await this.ensureEnabled();

    if (this.isHosting) {
      throw new Error('Cannot connect while hosting. Stop hosting first.');
    }

    if (this.connectedDevice) {
      throw new Error('Already connected. Disconnect first.');
    }

    try {
      // Connect to device
      // Use UTF-8 encoding for emojis and special characters
      const device = await RNBluetoothClassic.connectToDevice(deviceId, {
        delimiter: '\n',
        charset: 'UTF-8',
      });

      if (!device || (!device.address && !device.id)) {
        throw new Error('Invalid device received from connectToDevice()');
      }

      // Wait for socket to stabilize after connection (especially after pairing)
      await new Promise(resolve => setTimeout(resolve, 1000));

      this.connectedDevice = device;

      // Set up connection listeners first
      this._setupConnectionListeners();

      // Set up data listener AFTER connection is stable - use device-specific listener
      if (this.dataSubscription) {
        this.dataSubscription.remove();
        this.dataSubscription = null;
      }

      // Always set up data listener to ensure message protocol routing works
      if (device.address) {
        try {
          // Use device-specific read listener with device address
          this.dataSubscription = RNBluetoothClassic.onDeviceRead(
            device.address,
            data => {
              try {
                if (data && data.data) {
                  const rawData = String(data.data || '');
                  // Process through message protocol FIRST (this routes to registered handlers)
                  this._processIncomingData(rawData);
                  // Also call legacy callback for backward compatibility
                  if (typeof onData === 'function') {
                    onData(rawData);
                  }
                }
              } catch (e) {
                console.error('Error in onDeviceRead callback', e);
              }
            },
          );
        } catch (e) {
          console.warn('Failed to set up data listener', e);
          // Don't throw - connection is established, just data reading might fail
        }
      }

      return device;
    } catch (e) {
      // Clean up on failure
      this.connectedDevice = null;
      const errorMsg = e?.message || String(e) || 'Bluetooth connection failed';
      console.error('Bluetooth connection failed:', errorMsg, e);
      throw new Error(errorMsg);
    }
  }

  async disconnect() {
    // Stop hosting if active
    if (this.isHosting) {
      await this.stopHosting();
    }

    // Disconnect from device if connected
    if (this.connectedDevice) {
      try {
        await RNBluetoothClassic.disconnectFromDevice(
          this.connectedDevice.address || this.connectedDevice.id,
        );
      } catch (e) {
        console.warn('Bluetooth disconnect failed', e);
      }
    }

    this.connectedDevice = null;

    if (this.dataSubscription) {
      this.dataSubscription.remove();
      this.dataSubscription = null;
    }

    this.connectionSubscriptions.forEach(sub => sub.remove());
    this.connectionSubscriptions = [];
  }

  isConnected() {
    return this.connectedDevice !== null;
  }

  getIsHosting() {
    return this.isHosting;
  }

  async sendString(message) {
    if (!this.connectedDevice) {
      throw new Error('No active Bluetooth connection');
    }

    const deviceId = this.connectedDevice.address || this.connectedDevice.id;
    if (!deviceId) {
      throw new Error('Connected device has no address or id');
    }

    try {
      // Ensure UTF-8 encoding for emojis and special characters
      const payload = `${message}\n`;
      // Use writeToDevice which should handle UTF-8 by default in the library
      await RNBluetoothClassic.writeToDevice(deviceId, payload);
    } catch (e) {
      const errorMsg = e?.message || String(e) || 'Failed to send data';
      console.error('Send failed:', errorMsg, e);
      throw new Error(errorMsg);
    }
  }

  /**
   * Send a JSON message using the protocol
   * @param {object} message - Message object (will be serialized)
   */
  async sendMessage(message) {
    try {
      const jsonString = serializeMessage(message);
      await this.sendString(jsonString);
    } catch (e) {
      console.error('Failed to send message', e);
      throw e;
    }
  }

  /**
   * Register a message handler for a specific message type
   * @param {string} type - Message type (chat, tictactoe, rps, system)
   * @param {function} handler - Handler function that receives parsed message
   */
  setMessageHandler(type, handler) {
    if (this.messageHandlers.hasOwnProperty(type)) {
      this.messageHandlers[type] = handler;
    } else {
      console.warn(`Unknown message type for handler: ${type}`);
    }
  }

  /**
   * Process incoming raw string data and route to appropriate handler
   * @param {string} rawData - Raw string data from Bluetooth
   */
  _processIncomingData(rawData) {
    if (!rawData || typeof rawData !== 'string') {
      return;
    }

    // Handle multiple messages if delimited by newlines
    const lines = rawData.split('\n').filter(line => line.trim());

    for (const line of lines) {
      if (!line.trim()) continue;

      // Parse JSON message
      const message = parseMessage(line);
      if (!message) {
        // Not a valid JSON message, might be old format or corrupted
        console.warn('Failed to parse message:', line.substring(0, 50));
        continue;
      }

      // Route to appropriate handler
      const handler = this.messageHandlers[message.type];
      if (handler && typeof handler === 'function') {
        try {
          handler(message);
        } catch (e) {
          console.error(`Error in ${message.type} message handler:`, e);
        }
      } else {
        console.warn(`No handler registered for message type: ${message.type}`);
      }
    }
  }

  _setupConnectionListeners() {
    this.connectionSubscriptions.forEach(sub => sub.remove());
    this.connectionSubscriptions = [];

    // Use DEVICE_DISCONNECTED instead of CONNECTION_LOST (which doesn't exist)
    if (BluetoothEventType && BluetoothEventType.DEVICE_DISCONNECTED) {
      try {
        const disconnectedSub = RNBluetoothClassic.on(
          BluetoothEventType.DEVICE_DISCONNECTED,
          () => {
            try {
              this.connectedDevice = null;
              this.isHosting = false;
            } catch (e) {
              console.warn('Error in DEVICE_DISCONNECTED handler', e);
            }
          },
        );
        this.connectionSubscriptions.push(disconnectedSub);
      } catch (e) {
        console.warn('Failed to set up disconnection listener', e);
      }
    } else {
      // Fallback: use string directly if enum is not available
      try {
        const disconnectedSub = RNBluetoothClassic.on('DEVICE_DISCONNECTED', () => {
          try {
            this.connectedDevice = null;
            this.isHosting = false;
          } catch (e) {
            console.warn('Error in DEVICE_DISCONNECTED handler', e);
          }
        });
        this.connectionSubscriptions.push(disconnectedSub);
      } catch (e) {
        console.warn('Failed to set up disconnection listener with string', e);
      }
    }
  }

  getConnectedDevice() {
    return this.connectedDevice;
  }
}

const bluetoothService = new BluetoothService();

export default bluetoothService;


