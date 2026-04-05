import React, { createContext, useState, useContext, ReactNode, useCallback, useRef, useEffect } from 'react';
import { Alert } from 'react-native';
import tcpService from '../services/TcpService';
import {
    createGroupChatMessage,
    createGroupJoinMessage,
    createGroupLeaveMessage,
    createGroupMemberListUpdate,
    createGroupEndedMessage,
    MESSAGE_TYPES,
} from '../utils/MessageProtocol';
import {
    getDeviceId,
    getDeviceName,
    getDeviceIp,
    requestWifiPermissions,
} from '../utils/WifiPermissions';
import { GroupMember, GroupMessage } from '../types';

interface WifiGroupContextType {
    // Connection State
    isHost: boolean;
    isConnected: boolean;
    isSettingUp: boolean;

    // Host-specific
    hostIp: string | null;
    connectedClients: GroupMember[];

    // Client-specific  
    hostInfo: GroupMember | null;

    // User info
    deviceId: string;
    deviceName: string;

    // Messages
    groupMessages: GroupMessage[];

    // Actions
    startHosting: () => Promise<void>;
    stopHosting: () => Promise<void>;
    connectToHost: (hostIp: string) => Promise<void>;
    disconnect: () => Promise<void>;
    sendGroupMessage: (text: string) => Promise<void>;
    sendGameMessage: (message: any) => Promise<void>;
    setDeviceName: (name: string) => void;
    clearMessages: () => void;
    registerGameHandler: (type: string, handler: (msg: any) => void) => void;
    unregisterGameHandler: (type: string) => void;
}

const WifiGroupContext = createContext<WifiGroupContextType | undefined>(undefined);

export const WifiGroupProvider = ({ children }: { children: ReactNode }) => {
    // Connection state
    const [isHost, setIsHost] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const [isSettingUp, setIsSettingUp] = useState(false);

    // Host-specific
    const [hostIp, setHostIp] = useState<string | null>(null);
    const [connectedClients, setConnectedClients] = useState<GroupMember[]>([]);

    // Client-specific
    const [hostInfo, setHostInfo] = useState<GroupMember | null>(null);

    // User info
    const [deviceId] = useState(() => getDeviceId());
    const [deviceName, setDeviceNameState] = useState(() => getDeviceName());

    // Messages
    const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);

    // Refs to access latest state in callbacks
    const deviceIdRef = useRef(deviceId);
    const deviceNameRef = useRef(deviceName);
    const connectedClientsRef = useRef<GroupMember[]>([]);
    const gameHandlers = useRef<Map<string, (msg: any) => void>>(new Map());

    useEffect(() => {
        deviceNameRef.current = deviceName;
    }, [deviceName]);

    // Keep connectedClientsRef in sync with state
    useEffect(() => {
        connectedClientsRef.current = connectedClients;
    }, [connectedClients]);

    // ============ HOST FUNCTIONS ============

    const handleClientConnected = useCallback((client: GroupMember) => {
        console.log('Client connected:', client);

        setConnectedClients(prev => {
            // Update existing or add new
            const existing = prev.find(c => c.id === client.id);
            let updated;
            if (existing) {
                updated = prev.map(c => c.id === client.id ? { ...c, ...client } : c);
            } else {
                updated = [...prev, client];
            }
            // Eagerly sync ref so the member list broadcast below reads latest
            connectedClientsRef.current = updated;
            return updated;
        });

        // Broadcast join message
        const joinMsg = createGroupJoinMessage(client.id, client.name);
        tcpService.broadcastMessage(joinMsg);

        // Add system message
        if (client.name !== 'Unknown') {
            const systemMsg: GroupMessage = {
                id: `sys_${Date.now()}_join`,
                text: `${client.name} joined the group`,
                senderId: 'system',
                senderName: 'System',
                timestamp: Date.now(),
                isSystem: true,
            };
            setGroupMessages(prev => [...prev, systemMsg]);
        }

        // Send current member list to all
        // connectedClientsRef is already updated (eagerly synced above) and includes the new client
        const allMembers = [
            {
                id: deviceIdRef.current,
                name: deviceNameRef.current,
                ip: hostIp || '192.168.43.1',
                isHost: true,
                joinedAt: Date.now(),
            },
            ...connectedClientsRef.current,
        ];
        const memberListMsg = createGroupMemberListUpdate(allMembers);
        tcpService.broadcastMessage(memberListMsg);
    }, [hostIp]);

    const handleClientDisconnected = useCallback((client: GroupMember) => {
        console.log('Client disconnected:', client);

        setConnectedClients(prev => {
            const updated = prev.filter(c => c.id !== client.id);
            // Eagerly sync ref so the member list broadcast below reads latest
            connectedClientsRef.current = updated;
            return updated;
        });

        // Broadcast leave message
        const leaveMsg = createGroupLeaveMessage(client.id, client.name);
        tcpService.broadcastMessage(leaveMsg);

        // Broadcast updated member list to all remaining clients
        const allMembers = [
            {
                id: deviceIdRef.current,
                name: deviceNameRef.current,
                ip: hostIp || '192.168.43.1',
                isHost: true,
                joinedAt: Date.now(),
            },
            ...connectedClientsRef.current,
        ];
        const memberListMsg = createGroupMemberListUpdate(allMembers);
        tcpService.broadcastMessage(memberListMsg);

        // Add system message
        if (client.name !== 'Unknown') {
            const systemMsg: GroupMessage = {
                id: `sys_${Date.now()}_leave`,
                text: `${client.name} left the group`,
                senderId: 'system',
                senderName: 'System',
                timestamp: Date.now(),
                isSystem: true,
            };
            setGroupMessages(prev => [...prev, systemMsg]);
        }
    }, [hostIp]);

    const handleHostMessage = useCallback((message: any, clientId: string) => {
        console.log('Host received message:', message.type, 'from', clientId);

        // When client sends client_joined, it includes its real deviceId as senderId.
        // Re-key the TcpService client map so all downstream code uses the real ID.
        if (message.type === MESSAGE_TYPES.GROUP_SYSTEM && message.action === 'client_joined') {
            const realId = message.senderId;
            if (realId && realId !== clientId) {
                console.log(`Re-keying client: ${clientId} → ${realId}`);
                tcpService.rekeyClient(clientId, realId);

                // Update connectedClients to use the real ID
                setConnectedClients(prev => prev.map(c =>
                    c.id === clientId ? { ...c, id: realId } : c
                ));
            }
        }

        if (message.type === MESSAGE_TYPES.GROUP_CHAT) {
            // Add to messages
            const chatMsg: GroupMessage = {
                id: `msg_${Date.now()}_${Math.random()}`,
                text: message.text,
                senderId: message.senderId,
                senderName: message.senderName,
                timestamp: message.timestamp,
                isSystem: false,
            };
            setGroupMessages(prev => [...prev, chatMsg]);

            // Broadcast to all clients
            tcpService.broadcastMessage(message);
        } else if (gameHandlers.current.has(message.type)) {
            // Preserve client's real senderId if available, fall back to TCP-generated ID
            const realSenderId = message.senderId || clientId;
            const messageWithSender = { ...message, senderId: realSenderId };
            gameHandlers.current.get(message.type)?.(messageWithSender);
        }
    }, []);

    const startHosting = useCallback(async () => {
        if (isConnected) {
            throw new Error('Already connected');
        }

        setIsSettingUp(true);

        try {
            // Request permissions
            const granted = await requestWifiPermissions();
            if (!granted) {
                throw new Error('WiFi permissions denied');
            }

            // Get device IP
            const ip = await getDeviceIp();
            setHostIp(ip || '192.168.43.1');

            // Start TCP server
            await tcpService.startServer(
                handleClientConnected,
                handleHostMessage,
                handleClientDisconnected
            );

            setIsHost(true);
            setIsConnected(true);
            setConnectedClients([]);
            setGroupMessages([]);

            // Add system message
            const systemMsg: GroupMessage = {
                id: `sys_${Date.now()}_start`,
                text: 'Group chat started. Share your hotspot with others to join.',
                senderId: 'system',
                senderName: 'System',
                timestamp: Date.now(),
                isSystem: true,
            };
            setGroupMessages([systemMsg]);
        } catch (e: any) {
            console.error('Failed to start hosting:', e);
            throw e;
        } finally {
            setIsSettingUp(false);
        }
    }, [isConnected, handleClientConnected, handleClientDisconnected, handleHostMessage]);

    const stopHosting = useCallback(async () => {
        if (!isHost) return;

        // Broadcast end message
        const endMsg = createGroupEndedMessage();
        tcpService.broadcastMessage(endMsg);

        // Wait a bit for message to send
        await new Promise(resolve => setTimeout(resolve, 500));

        tcpService.stopServer();

        setIsHost(false);
        setIsConnected(false);
        setHostIp(null);
        setConnectedClients([]);
    }, [isHost]);

    // ============ CLIENT FUNCTIONS ============

    const handleServerMessage = useCallback((message: any) => {
        console.log('Client received message:', message.type);

        if (message.type === MESSAGE_TYPES.GROUP_CHAT) {
            // Don't add our own messages again
            if (message.senderId === deviceIdRef.current) return;

            const chatMsg: GroupMessage = {
                id: `msg_${Date.now()}_${Math.random()}`,
                text: message.text,
                senderId: message.senderId,
                senderName: message.senderName,
                timestamp: message.timestamp,
                isSystem: false,
            };
            setGroupMessages(prev => [...prev, chatMsg]);
        } else if (message.type === MESSAGE_TYPES.GROUP_SYSTEM) {
            if (message.action === 'member_joined' && message.memberId !== deviceIdRef.current) {
                const systemMsg: GroupMessage = {
                    id: `sys_${Date.now()}_join`,
                    text: `${message.memberName} joined the group`,
                    senderId: 'system',
                    senderName: 'System',
                    timestamp: message.timestamp,
                    isSystem: true,
                };
                setGroupMessages(prev => [...prev, systemMsg]);
            } else if (message.action === 'member_left') {
                const systemMsg: GroupMessage = {
                    id: `sys_${Date.now()}_leave`,
                    text: `${message.memberName} left the group`,
                    senderId: 'system',
                    senderName: 'System',
                    timestamp: message.timestamp,
                    isSystem: true,
                };
                setGroupMessages(prev => [...prev, systemMsg]);
            } else if (message.action === 'member_list') {
                // Update connected clients list
                const clients = message.members.filter((m: GroupMember) => !m.isHost);
                setConnectedClients(clients);

                // Update host info
                const host = message.members.find((m: GroupMember) => m.isHost);
                if (host) {
                    setHostInfo(host);
                }
            } else if (message.action === 'group_ended') {
                Alert.alert('Group Ended', 'The host has ended the group chat.');
                disconnect();
            }
        } else if (gameHandlers.current.has(message.type)) {
            // Dispatch to game handler
            gameHandlers.current.get(message.type)?.(message);
        }
    }, []);

    const handleServerDisconnected = useCallback(() => {
        console.log('Disconnected from server');
        setIsConnected(false);
        setHostInfo(null);
        setConnectedClients([]);

        const systemMsg: GroupMessage = {
            id: `sys_${Date.now()}_disconnect`,
            text: 'Disconnected from group',
            senderId: 'system',
            senderName: 'System',
            timestamp: Date.now(),
            isSystem: true,
        };
        setGroupMessages(prev => [...prev, systemMsg]);
    }, []);

    const connectToHost = useCallback(async (targetHostIp: string) => {
        if (isConnected) {
            throw new Error('Already connected');
        }

        setIsSettingUp(true);

        try {
            // Request permissions
            const granted = await requestWifiPermissions();
            if (!granted) {
                throw new Error('WiFi permissions denied');
            }

            // Connect to host
            await tcpService.connectToServer(
                targetHostIp,
                handleServerMessage,
                handleServerDisconnected
            );

            setIsHost(false);
            setIsConnected(true);
            setHostInfo({
                id: 'host',
                name: 'Host',
                ip: targetHostIp,
                isHost: true,
                joinedAt: Date.now(),
            });
            setGroupMessages([]);

            // Send our info to host
            const joinMsg = createGroupChatMessage(
                `${deviceNameRef.current} joined the group`,
                deviceIdRef.current,
                deviceNameRef.current
            );
            tcpService.sendToHost({
                ...joinMsg,
                type: MESSAGE_TYPES.GROUP_SYSTEM,
                action: 'client_joined',
            });

            // Add system message
            const systemMsg: GroupMessage = {
                id: `sys_${Date.now()}_joined`,
                text: 'Connected to group chat',
                senderId: 'system',
                senderName: 'System',
                timestamp: Date.now(),
                isSystem: true,
            };
            setGroupMessages([systemMsg]);
        } catch (e: any) {
            console.error('Failed to connect to host:', e);
            throw e;
        } finally {
            setIsSettingUp(false);
        }
    }, [isConnected, handleServerMessage, handleServerDisconnected]);

    const disconnect = useCallback(async () => {
        if (isHost) {
            await stopHosting();
        } else {
            tcpService.disconnectFromServer();
        }

        setIsConnected(false);
        setIsHost(false);
        setHostInfo(null);
        setConnectedClients([]);
    }, [isHost, stopHosting]);

    // ============ MESSAGE FUNCTIONS ============

    const sendGroupMessage = useCallback(async (text: string) => {
        if (!isConnected || !text.trim()) return;

        const message = createGroupChatMessage(
            text.trim(),
            deviceIdRef.current,
            deviceNameRef.current
        );

        // Add to our messages immediately
        const chatMsg: GroupMessage = {
            id: `msg_${Date.now()}_${Math.random()}`,
            text: text.trim(),
            senderId: deviceIdRef.current,
            senderName: deviceNameRef.current,
            timestamp: Date.now(),
            isSystem: false,
        };
        setGroupMessages(prev => [...prev, chatMsg]);

        if (isHost) {
            // Broadcast to all clients
            tcpService.broadcastMessage(message);
        } else {
            // Send to host
            tcpService.sendToHost(message);
        }
    }, [isConnected, isHost]);

    const setDeviceName = useCallback((name: string) => {
        setDeviceNameState(name || getDeviceName());
    }, []);

    const clearMessages = useCallback(() => {
        setGroupMessages([]);
    }, []);

    const sendGameMessage = useCallback(async (message: any) => {
        if (!isConnected) return;

        // Ensure message is a string
        const msgString = typeof message === 'string' ? message : JSON.stringify(message);

        if (isHost) {
            tcpService.broadcastMessage(message);
        } else {
            tcpService.sendToHost(message);
        }
    }, [isConnected, isHost]);

    const registerGameHandler = useCallback((type: string, handler: (msg: any) => void) => {
        gameHandlers.current.set(type, handler);
    }, []);

    const unregisterGameHandler = useCallback((type: string) => {
        gameHandlers.current.delete(type);
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            tcpService.cleanup();
        };
    }, []);

    return (
        <WifiGroupContext.Provider
            value={{
                isHost,
                isConnected,
                isSettingUp,
                hostIp,
                connectedClients,
                hostInfo,
                deviceId,
                deviceName,
                groupMessages,
                startHosting,
                stopHosting,
                connectToHost,
                disconnect,
                sendGroupMessage,
                sendGameMessage,
                setDeviceName,
                clearMessages,
                registerGameHandler,
                unregisterGameHandler,
            }}>
            {children}
        </WifiGroupContext.Provider>
    );
};

export const useWifiGroup = () => {
    const context = useContext(WifiGroupContext);
    if (!context) {
        throw new Error('useWifiGroup must be used within a WifiGroupProvider');
    }
    return context;
};
