import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, SafeAreaView, Modal, BackHandler } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useWifiGroup } from '../context/WifiGroupContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';
import { MESSAGE_TYPES, createMessage } from '../utils/MessageProtocol';

// Helper to get color code
const getColorCode = (name: string) => {
    switch (name) {
        case 'red': return '#FF5252';
        case 'blue': return '#448AFF';
        case 'green': return '#69F0AE';
        case 'yellow': return '#FFD700';
        default: return '#999';
    }
};

const DotsAndBoxesLobbyScreen = () => {
    const navigation = useNavigation();
    const { theme } = useTheme();
    const {
        isHost,
        connectedClients,
        hostInfo,
        deviceId,
        deviceName,
        sendGameMessage,
        registerGameHandler,
        unregisterGameHandler
    } = useWifiGroup();

    const [players, setPlayers] = useState<any[]>([]);
    const [showExitModal, setShowExitModal] = useState(false);

    // Intercept Android hardware back button
    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            setShowExitModal(true);
            return true; // Prevent default back
        });
        return () => backHandler.remove();
    }, []);

    useEffect(() => {
        updatePlayerList();

        const handleMessage = (msg: any) => {
            if (msg.payload?.action === 'START_GAME') {
                (navigation as any).navigate('DotsAndBoxes', {
                    playerIds: msg.payload.playerIds,
                    playerNames: msg.payload.playerNames || {},
                });
            } else if (msg.payload?.action === 'LOBBY_CLOSED') {
                // Host closed the lobby — show alert and go back
                Alert.alert(
                    'Lobby Closed',
                    'The host has left the lobby.',
                    [{ text: 'OK', onPress: () => navigation.goBack() }],
                    { cancelable: false }
                );
            }
        };

        registerGameHandler(MESSAGE_TYPES.DOTS_AND_BOXES, handleMessage);

        return () => {
            unregisterGameHandler(MESSAGE_TYPES.DOTS_AND_BOXES);
        };
    }, []);

    useEffect(() => {
        updatePlayerList();
    }, [connectedClients, hostInfo, isHost]);

    const updatePlayerList = () => {
        const allPlayers: any[] = [];

        const host = isHost ? {
            id: deviceId,
            name: deviceName,
            isHost: true,
        } : hostInfo;

        if (host) {
            allPlayers.push({
                ...host,
                displayName: host.id === deviceId ? `${host.name} (You)` : host.name,
                color: 'red'
            });
        }

        const clientList = connectedClients.map((client, index) => ({
            ...client,
            displayName: client.id === deviceId ? `${client.name} (You)` : client.name,
            color: index === 0 ? 'blue' : index === 1 ? 'green' : 'yellow'
        }));

        clientList.forEach(client => {
            if (client.id !== (host?.id || '')) {
                allPlayers.push(client);
            }
        });

        setPlayers(allPlayers);
    };

    const handleLeaveLobby = useCallback(() => {
        setShowExitModal(false);

        if (isHost) {
            // Broadcast LOBBY_CLOSED to all clients
            const closeMsg = createMessage(MESSAGE_TYPES.DOTS_AND_BOXES, {
                action: 'LOBBY_CLOSED',
            });
            sendGameMessage(closeMsg);
        }

        // Navigate back
        navigation.goBack();
    }, [isHost, sendGameMessage, navigation]);

    const startGame = () => {
        if (!isHost) return;

        if (players.length < 2) {
            Alert.alert('Not enough players', 'Need at least 2 players to start.');
            return;
        }
        if (players.length > 4) {
            Alert.alert('Too many players', 'Max 4 players allowed.');
            return;
        }

        const playerIds = players.map(p => p.id);
        const playerNames: { [id: string]: string } = {};
        players.forEach(p => {
            playerNames[p.id] = p.displayName || p.name || p.id.slice(0, 6);
        });

        const startMsg = createMessage(MESSAGE_TYPES.DOTS_AND_BOXES, {
            action: 'START_GAME',
            playerIds,
            playerNames,
        });
        sendGameMessage(startMsg);

        (navigation as any).navigate('DotsAndBoxes', {
            playerIds,
            playerNames,
        });
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
            <View style={[styles.header, { borderBottomColor: theme.border }]}>
                <TouchableOpacity onPress={() => setShowExitModal(true)}>
                    <Text style={[styles.backText, { color: theme.text.primary }]}>← Back</Text>
                </TouchableOpacity>
                <Text style={[styles.title, { color: theme.text.primary }]}>Dots & Boxes Lobby</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
                    {isHost ? 'You are the Host' : 'Waiting for Host to start...'}
                </Text>

                <View style={[styles.countBadge, { backgroundColor: theme.surfaceSecondary }]}>
                    <Text style={[styles.countText, { color: theme.text.primary }]}>
                        Players: {players.length} / 4
                    </Text>
                </View>

                <View style={styles.playerList}>
                    {players.map((p) => (
                        <View key={p.id} style={[
                            styles.playerItem,
                            { backgroundColor: theme.surface },
                            shadows.sm
                        ]}>
                            <View style={[styles.colorDot, { backgroundColor: getColorCode(p.color) }]} />
                            <Text style={[styles.playerName, { color: theme.text.primary }]}>
                                {p.displayName || p.name}
                            </Text>
                            {p.isHost && (
                                <View style={[styles.hostBadgeContainer, { backgroundColor: theme.surfaceSecondary }]}>
                                    <Text style={[styles.hostBadgeText, { color: theme.text.secondary }]}>HOST</Text>
                                </View>
                            )}
                        </View>
                    ))}
                    {!isHost && players.length === 0 && (
                        <Text style={{ color: theme.text.tertiary, textAlign: 'center', marginTop: spacing.md }}>
                            Joined Group. Waiting for player list...
                        </Text>
                    )}
                </View>

                {isHost && (
                    <TouchableOpacity
                        style={[
                            styles.startButton,
                            {
                                backgroundColor: players.length >= 2 ? theme.primary : theme.border,
                                opacity: players.length >= 2 ? 1 : 0.6
                            },
                            shadows.md
                        ]}
                        disabled={players.length < 2}
                        onPress={startGame}
                    >
                        <Text style={[styles.startButtonText, { color: players.length >= 2 ? theme.text.inverse : theme.text.tertiary }]}>
                            START GAME
                        </Text>
                    </TouchableOpacity>
                )}
            </ScrollView>

            {/* Exit Confirmation Modal */}
            <Modal visible={showExitModal} transparent animationType="fade">
                <View style={[styles.modalBg, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
                    <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Leave Lobby?</Text>
                        <Text style={[styles.modalText, { color: theme.text.secondary }]}>
                            {isHost
                                ? 'As the host, leaving will close the lobby for all players.'
                                : 'Are you sure you want to leave the lobby?'}
                        </Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                onPress={() => setShowExitModal(false)}
                                style={[styles.modalBtn, { backgroundColor: theme.surfaceSecondary }]}
                            >
                                <Text style={{ color: theme.text.primary, fontWeight: typography.weights.medium }}>Stay</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleLeaveLobby}
                                style={[styles.modalBtn, { backgroundColor: theme.error }]}
                            >
                                <Text style={{ color: '#fff', fontWeight: typography.weights.medium }}>Leave</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderBottomWidth: 1,
    },
    backText: {
        fontSize: typography.sizes.md,
        marginRight: spacing.md,
    },
    title: {
        fontSize: typography.sizes.xl,
        fontWeight: typography.weights.bold,
    },
    content: {
        padding: spacing.lg,
        alignItems: 'center',
    },
    subtitle: {
        fontSize: typography.sizes.md,
        marginBottom: spacing.md,
    },
    countBadge: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.full,
        marginBottom: spacing.xl,
    },
    countText: {
        fontSize: typography.sizes.sm,
        fontWeight: typography.weights.bold,
    },
    playerList: {
        width: '100%',
        marginBottom: spacing.xl,
    },
    playerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: borderRadius.md,
        marginBottom: spacing.sm,
    },
    colorDot: {
        width: 16,
        height: 16,
        borderRadius: 8,
        marginRight: spacing.sm
    },
    playerName: {
        fontSize: typography.sizes.lg,
        flex: 1,
        fontWeight: typography.weights.medium,
    },
    hostBadgeContainer: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.xs,
        overflow: 'hidden'
    },
    hostBadgeText: {
        fontSize: typography.sizes.xs,
        fontWeight: typography.weights.bold,
    },
    startButton: {
        width: '100%',
        padding: spacing.md,
        borderRadius: borderRadius.md,
        alignItems: 'center',
    },
    startButtonText: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.bold,
    },
    modalBg: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        padding: spacing.lg,
        borderRadius: borderRadius.lg,
        width: '80%',
        ...shadows.lg,
    },
    modalTitle: {
        fontSize: typography.sizes.xl,
        fontWeight: typography.weights.bold,
        marginBottom: spacing.sm,
    },
    modalText: {
        marginBottom: spacing.lg,
        fontSize: typography.sizes.md,
        lineHeight: 22,
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: spacing.md,
    },
    modalBtn: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderRadius: borderRadius.sm,
    },
});

export default DotsAndBoxesLobbyScreen;
