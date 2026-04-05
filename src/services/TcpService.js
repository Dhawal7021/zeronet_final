/**
 * TCP Service for WiFi Group Chat
 * Handles TCP server (host) and client connections for offline group messaging
 */

import TcpSocket from 'react-native-tcp-socket';

const PORT = 4000;
const DEFAULT_HOST_IP = '192.168.43.1';

// Message delimiter for TCP stream
const MESSAGE_DELIMITER = '\n<<END>>\n';

class TcpService {
    constructor() {
        // Server state
        this.server = null;
        this.clients = new Map(); // Map<socket.id, {socket, clientInfo}>
        this.isHosting = false;

        // Client state
        this.clientSocket = null;
        this.isConnectedAsClient = false;

        // Callbacks
        this.onClientConnectedCallback = null;
        this.onClientDisconnectedCallback = null;
        this.onMessageCallback = null;
        this.onDisconnectedCallback = null;

        // Buffer for handling partial messages
        this.receiveBuffer = '';
    }

    // ============ HOST (SERVER) FUNCTIONS ============

    /**
     * Start TCP server for hosting group chat
     * @param {function} onClientConnected - Called when a client connects
     * @param {function} onMessage - Called when message received
     * @param {function} onClientDisconnected - Called when a client disconnects
     * @returns {Promise<void>}
     */
    async startServer(onClientConnected, onMessage, onClientDisconnected) {
        if (this.isHosting) {
            throw new Error('Server already running');
        }

        this.onClientConnectedCallback = onClientConnected;
        this.onMessageCallback = onMessage;
        this.onClientDisconnectedCallback = onClientDisconnected;

        return new Promise((resolve, reject) => {
            try {
                this.server = TcpSocket.createServer((socket) => {
                    this._handleClientConnection(socket);
                });

                this.server.on('error', (error) => {
                    console.error('TCP Server error:', error);
                    if (!this.isHosting) {
                        reject(error);
                    }
                });

                this.server.on('close', () => {
                    console.log('TCP Server closed');
                    this.isHosting = false;
                });

                // Listen on all interfaces
                this.server.listen({ port: PORT, host: '0.0.0.0' }, () => {
                    console.log(`TCP Server listening on port ${PORT}`);
                    this.isHosting = true;
                    resolve();
                });
            } catch (e) {
                console.error('Failed to start TCP server:', e);
                reject(e);
            }
        });
    }

    /**
     * Handle new client connection
     * @param {TcpSocket} socket 
     */
    _handleClientConnection(socket) {
        const clientId = `client_${socket.remoteAddress}_${Date.now()}`;
        console.log(`Client connected: ${clientId} from ${socket.remoteAddress}`);

        // Store client info
        const clientInfo = {
            socket,
            id: clientId,
            ip: socket.remoteAddress,
            name: 'Unknown',
            joinedAt: Date.now(),
            buffer: '',
        };
        this.clients.set(clientId, clientInfo);

        // Use clientInfo reference (not closure clientId) because rekeyClient may change the key
        // clientInfo.id is mutated by rekeyClient, so it always reflects the current canonical ID

        // Handle data from this client
        socket.on('data', (data) => {
            this._handleClientData(clientInfo, data);
        });

        // Handle client errors
        socket.on('error', (error) => {
            console.error(`Client ${clientInfo.id} error:`, error);
            this._handleClientDisconnect(clientInfo.id);
        });

        // Handle client disconnect
        socket.on('close', () => {
            console.log(`Client ${clientInfo.id} disconnected`);
            this._handleClientDisconnect(clientInfo.id);
        });

        // Notify callback
        if (this.onClientConnectedCallback) {
            this.onClientConnectedCallback({
                id: clientId,
                ip: socket.remoteAddress,
                name: 'Unknown',
                isHost: false,
                joinedAt: Date.now(),
            });
        }
    }

    /**
     * Handle data received from a client
     * @param {object} clientInfo - Reference to client info object (NOT stale ID)
     */
    _handleClientData(clientInfo, data) {
        if (!clientInfo) return;

        // Append to buffer
        clientInfo.buffer += data.toString();

        // Process complete messages
        const messages = clientInfo.buffer.split(MESSAGE_DELIMITER);

        // Keep the last incomplete message in buffer
        clientInfo.buffer = messages.pop() || '';

        for (const msgStr of messages) {
            if (!msgStr.trim()) continue;

            try {
                const message = JSON.parse(msgStr.trim());

                // Update client name if provided in message
                if (message.senderName && clientInfo.name === 'Unknown') {
                    clientInfo.name = message.senderName;
                    // Notify about name update
                    if (this.onClientConnectedCallback) {
                        this.onClientConnectedCallback({
                            id: clientInfo.id,
                            ip: clientInfo.ip,
                            name: message.senderName,
                            isHost: false,
                            joinedAt: clientInfo.joinedAt,
                        });
                    }
                }

                // Notify message callback with current canonical ID
                if (this.onMessageCallback) {
                    this.onMessageCallback(message, clientInfo.id);
                }
            } catch (e) {
                console.warn('Failed to parse client message:', e, msgStr.substring(0, 100));
            }
        }
    }

    /**
     * Handle client disconnect
     */
    _handleClientDisconnect(clientId) {
        const clientInfo = this.clients.get(clientId);
        if (!clientInfo) return;

        try {
            clientInfo.socket.destroy();
        } catch (e) {
            // Ignore
        }

        this.clients.delete(clientId);

        if (this.onClientDisconnectedCallback) {
            this.onClientDisconnectedCallback({
                id: clientId,
                ip: clientInfo.ip,
                name: clientInfo.name,
                isHost: false,
                joinedAt: clientInfo.joinedAt,
            });
        }
    }

    /**
     * Broadcast message to all connected clients
     * @param {object} message - Message object to broadcast
     */
    broadcastMessage(message) {
        if (!this.isHosting) {
            console.warn('Cannot broadcast: not hosting');
            return;
        }

        const messageStr = JSON.stringify(message) + MESSAGE_DELIMITER;

        for (const [clientId, clientInfo] of this.clients) {
            try {
                clientInfo.socket.write(messageStr);
            } catch (e) {
                console.error(`Failed to send to ${clientId}:`, e);
            }
        }
    }

    /**
     * Send message to a specific client
     * @param {string} clientId 
     * @param {object} message 
     */
    sendToClient(clientId, message) {
        const clientInfo = this.clients.get(clientId);
        if (!clientInfo) {
            console.warn(`Client ${clientId} not found`);
            return;
        }

        try {
            const messageStr = JSON.stringify(message) + MESSAGE_DELIMITER;
            clientInfo.socket.write(messageStr);
        } catch (e) {
            console.error(`Failed to send to ${clientId}:`, e);
        }
    }

    /**
     * Stop the TCP server
     */
    stopServer() {
        console.log('Stopping TCP server...');

        // Disconnect all clients
        for (const [clientId, clientInfo] of this.clients) {
            try {
                clientInfo.socket.destroy();
            } catch (e) {
                // Ignore
            }
        }
        this.clients.clear();

        // Close server
        if (this.server) {
            try {
                this.server.close();
            } catch (e) {
                console.warn('Error closing server:', e);
            }
            this.server = null;
        }

        this.isHosting = false;
        this.onClientConnectedCallback = null;
        this.onClientDisconnectedCallback = null;
        this.onMessageCallback = null;
    }

    /**
     * Get list of connected clients
     * @returns {Array}
     */
    getConnectedClients() {
        const clients = [];
        for (const [clientId, clientInfo] of this.clients) {
            clients.push({
                id: clientId,
                ip: clientInfo.ip,
                name: clientInfo.name,
                isHost: false,
                joinedAt: clientInfo.joinedAt,
            });
        }
        return clients;
    }

    /**
     * Re-key a client entry with a new canonical ID (when we learn their real deviceId)
     * @param {string} oldId - Current TCP-generated ID
     * @param {string} newId - Client's real device ID
     */
    rekeyClient(oldId, newId) {
        const clientInfo = this.clients.get(oldId);
        if (!clientInfo) return;
        clientInfo.id = newId;
        this.clients.delete(oldId);
        this.clients.set(newId, clientInfo);
        console.log(`Re-keyed client: ${oldId} → ${newId}`);
    }

    // ============ CLIENT FUNCTIONS ============

    /**
     * Connect to a host's TCP server
     * @param {string} hostIp - Host IP address
     * @param {function} onMessage - Called when message received
     * @param {function} onDisconnected - Called when disconnected
     * @returns {Promise<void>}
     */
    async connectToServer(hostIp, onMessage, onDisconnected) {
        if (this.isConnectedAsClient) {
            throw new Error('Already connected to a server');
        }

        this.onMessageCallback = onMessage;
        this.onDisconnectedCallback = onDisconnected;

        return new Promise((resolve, reject) => {
            try {
                this.clientSocket = TcpSocket.createConnection({
                    port: PORT,
                    host: hostIp,
                }, () => {
                    console.log(`Connected to host at ${hostIp}:${PORT}`);
                    this.isConnectedAsClient = true;
                    resolve();
                });

                this.receiveBuffer = '';

                this.clientSocket.on('data', (data) => {
                    this._handleServerData(data);
                });

                this.clientSocket.on('error', (error) => {
                    console.error('TCP Client error:', error);
                    if (!this.isConnectedAsClient) {
                        reject(error);
                    } else {
                        this._handleServerDisconnect();
                    }
                });

                this.clientSocket.on('close', () => {
                    console.log('Disconnected from server');
                    this._handleServerDisconnect();
                });

                // Connection timeout
                setTimeout(() => {
                    if (!this.isConnectedAsClient) {
                        try {
                            this.clientSocket.destroy();
                        } catch (e) { }
                        this.clientSocket = null;
                        reject(new Error('Connection timeout'));
                    }
                }, 10000);
            } catch (e) {
                console.error('Failed to connect to server:', e);
                reject(e);
            }
        });
    }

    /**
     * Handle data received from server
     */
    _handleServerData(data) {
        // Append to buffer
        this.receiveBuffer += data.toString();

        // Process complete messages
        const messages = this.receiveBuffer.split(MESSAGE_DELIMITER);

        // Keep the last incomplete message in buffer
        this.receiveBuffer = messages.pop() || '';

        for (const msgStr of messages) {
            if (!msgStr.trim()) continue;

            try {
                const message = JSON.parse(msgStr.trim());

                if (this.onMessageCallback) {
                    this.onMessageCallback(message);
                }
            } catch (e) {
                console.warn('Failed to parse server message:', e, msgStr.substring(0, 100));
            }
        }
    }

    /**
     * Handle server disconnect
     */
    _handleServerDisconnect() {
        if (!this.isConnectedAsClient) return;

        this.isConnectedAsClient = false;

        try {
            this.clientSocket?.destroy();
        } catch (e) {
            // Ignore
        }
        this.clientSocket = null;
        this.receiveBuffer = '';

        if (this.onDisconnectedCallback) {
            this.onDisconnectedCallback();
        }
    }

    /**
     * Send message to host
     * @param {object} message - Message object
     */
    sendToHost(message) {
        if (!this.isConnectedAsClient || !this.clientSocket) {
            console.warn('Cannot send: not connected to server');
            return;
        }

        try {
            const messageStr = JSON.stringify(message) + MESSAGE_DELIMITER;
            this.clientSocket.write(messageStr);
        } catch (e) {
            console.error('Failed to send to host:', e);
        }
    }

    /**
     * Disconnect from server
     */
    disconnectFromServer() {
        console.log('Disconnecting from server...');

        if (this.clientSocket) {
            try {
                this.clientSocket.destroy();
            } catch (e) {
                // Ignore
            }
            this.clientSocket = null;
        }

        this.isConnectedAsClient = false;
        this.receiveBuffer = '';
        this.onMessageCallback = null;
        this.onDisconnectedCallback = null;
    }

    // ============ UTILITY FUNCTIONS ============

    /**
     * Check if currently hosting
     * @returns {boolean}
     */
    getIsHosting() {
        return this.isHosting;
    }

    /**
     * Check if connected as client
     * @returns {boolean}
     */
    getIsConnectedAsClient() {
        return this.isConnectedAsClient;
    }

    /**
     * Get default host IP
     * @returns {string}
     */
    getDefaultHostIp() {
        return DEFAULT_HOST_IP;
    }

    /**
     * Get server port
     * @returns {number}
     */
    getPort() {
        return PORT;
    }

    /**
     * Clean up all connections
     */
    cleanup() {
        this.stopServer();
        this.disconnectFromServer();
    }
}

// Singleton instance
const tcpService = new TcpService();

export default tcpService;
export { PORT, DEFAULT_HOST_IP };
