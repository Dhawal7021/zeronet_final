import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { Alert, Platform } from 'react-native';
import RNBluetoothClassic from 'react-native-bluetooth-classic';
import bluetoothService from '../services/BluetoothService';
import { ChatMessage } from '../types';
import { createChatMessage, MESSAGE_TYPES } from '../utils/MessageProtocol';

interface BluetoothContextType {
    isConnected: boolean;
    connectedDevice: any | null;
    devices: any[];
    isScanning: boolean;
    isHosting: boolean;
    messages: ChatMessage[];

    scanDevices: () => Promise<void>;
    startHosting: () => Promise<void>;
    stopHosting: () => Promise<void>;
    connectToDevice: (device: any) => Promise<void>;
    disconnect: () => Promise<void>;
    sendMessage: (text: string) => Promise<void>;
}

const BluetoothContext = createContext<BluetoothContextType | undefined>(undefined);

export const BluetoothProvider = ({ children }: { children: ReactNode }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [connectedDevice, setConnectedDevice] = useState<any | null>(null);
    const [devices, setDevices] = useState<any[]>([]);
    const [isScanning, setIsScanning] = useState(false);
    const [isHosting, setIsHosting] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);

    // Initial Setup
    useEffect(() => {
        checkPermissionsAndState();

        // Global connection listeners
        const connectedSub = RNBluetoothClassic.onDeviceConnected((event: any) => {
            const device = event?.device;
            if (device) {
                console.log('Context: Device Connected', device.name);
                setConnectedDevice(device);
                setIsConnected(true);
                setIsHosting(false);
                bluetoothService.connectedDevice = device; // Sync service
            }
        });

        const disconnectedSub = RNBluetoothClassic.onDeviceDisconnected(() => {
            console.log('Context: Device Disconnected');
            setConnectedDevice(null);
            setIsConnected(false);
            setIsHosting(false);
            bluetoothService.connectedDevice = null;
            bluetoothService.isHosting = false;
        });

        // Global Chat Handler
        bluetoothService.setMessageHandler(MESSAGE_TYPES.CHAT, (message: any) => {
            console.log('Context: Received Chat', message);
            if (message && message.payload && message.payload.text) {
                const chatMessage: ChatMessage = {
                    id: `msg_${message.timestamp}_${Math.random()}`,
                    text: String(message.payload.text || ''),
                    sender: String(message.payload.sender || 'Other'),
                    timestamp: message.timestamp || Date.now(),
                    isSent: false,
                };
                setMessages(prev => [...prev, chatMessage]);
            }
        });

        return () => {
            connectedSub.remove();
            disconnectedSub.remove();
        };
    }, []);

    const checkPermissionsAndState = async () => {
        try {
            await bluetoothService.ensurePermissions();
            const bonded = await bluetoothService.getBondedDevices();
            setDevices(bonded || []);

            const connected = bluetoothService.getConnectedDevice();
            if (connected) {
                setConnectedDevice(connected);
                setIsConnected(true);
            }

            const hosting = bluetoothService.getIsHosting();
            if (hosting) {
                setIsHosting(true);
            }
        } catch (e) {
            console.warn('Init failed', e);
        }
    };

    const scanDevices = async () => {
        setIsScanning(true);
        try {
            const discovered = await bluetoothService.scanDevices();
            const bonded = await bluetoothService.getBondedDevices();

            // Merge and dedup
            const all = [...bonded, ...(discovered || [])];
            const unique = all.filter((d, index, self) =>
                index === self.findIndex(t => (t.address || t.id) === (d.address || d.id))
            );

            setDevices(unique);
        } catch (e: any) {
            Alert.alert('Scan Failed', e.message);
        } finally {
            setIsScanning(false);
        }
    };

    const startHosting = async () => {
        if (isHosting) return;
        try {
            setIsHosting(true);
            const connected = await bluetoothService.startHosting(() => { });
            if (connected) {
                setConnectedDevice(connected);
                setIsConnected(true);
                setIsHosting(false);
            }
        } catch (e: any) {
            setIsHosting(false);
            // If cancelled or failed, just reset
            if (!e.message?.includes('cancelled')) {
                Alert.alert('Hosting Error', e.message);
            }
        }
    };

    const stopHosting = async () => {
        try {
            await bluetoothService.stopHosting();
            setIsHosting(false);
        } catch (e) {
            console.warn(e);
        }
    };

    const connectToDevice = async (device: any) => {
        try {
            const id = device.address || device.id;
            const connected = await bluetoothService.connectToDevice(id, () => { });
            setConnectedDevice(connected);
            setIsConnected(true);
        } catch (e: any) {
            // Rethrow for UI handling - ConnectionScreen shows custom modal
            throw e;
        }
    };

    const disconnect = async () => {
        try {
            await bluetoothService.disconnect();
            setConnectedDevice(null);
            setIsConnected(false);
        } catch (e) {
            console.warn(e);
        }
    };

    const sendMessage = async (text: string) => {
        if (!isConnected) {
            Alert.alert('Not Connected', 'You are not connected to any device.');
            return;
        }

        try {
            const json = createChatMessage(text, 'You');
            await bluetoothService.sendString(json);

            const chatMessage: ChatMessage = {
                id: `msg_${Date.now()}_${Math.random()}`,
                text: text,
                sender: 'You',
                timestamp: Date.now(),
                isSent: true,
            };
            setMessages(prev => [...prev, chatMessage]);
        } catch (e: any) {
            console.error('Send failed', e);
            Alert.alert('Send Failed', e.message);
            throw e;
        }
    };

    return (
        <BluetoothContext.Provider
            value={{
                isConnected,
                connectedDevice,
                devices,
                isScanning,
                isHosting,
                messages,
                scanDevices,
                startHosting,
                stopHosting,
                connectToDevice,
                disconnect,
                sendMessage,
            }}>
            {children}
        </BluetoothContext.Provider>
    );
};

export const useBluetooth = () => {
    const context = useContext(BluetoothContext);
    if (!context) {
        throw new Error('useBluetooth must be used within a BluetoothProvider');
    }
    return context;
};
