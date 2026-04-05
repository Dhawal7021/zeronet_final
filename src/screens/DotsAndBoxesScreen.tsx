import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Alert, TouchableOpacity, Modal, BackHandler } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useWifiGroup } from '../context/WifiGroupContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';
import { MESSAGE_TYPES, createMessage } from '../utils/MessageProtocol';
import Engine, { DotsAndBoxesState, MoveAction } from '../game/DotsAndBoxesEngine';
import Board from '../components/dotsandboxes/Board';

type GameRouteParams = {
    playerIds: string[];
    playerNames: { [id: string]: string };
};

const DotsAndBoxesScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { playerIds, playerNames } = route.params as GameRouteParams;
    const { theme } = useTheme();
    const {
        isHost,
        deviceId,
        sendGameMessage,
        registerGameHandler,
        unregisterGameHandler,
    } = useWifiGroup();

    const [gameState, setGameState] = useState<DotsAndBoxesState | null>(null);
    const [showExitModal, setShowExitModal] = useState(false);

    const gameStateRef = useRef<DotsAndBoxesState | null>(null);

    useEffect(() => {
        gameStateRef.current = gameState;
    }, [gameState]);

    // Intercept Android hardware back button
    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            setShowExitModal(true);
            return true;
        });
        return () => backHandler.remove();
    }, []);

    const broadcastState = useCallback((state: DotsAndBoxesState) => {
        const msg = createMessage(MESSAGE_TYPES.DOTS_AND_BOXES, {
            subType: 'STATE_UPDATE',
            state
        });
        sendGameMessage(msg);
    }, [sendGameMessage]);

    const handleClientAction = useCallback((actionPayload: any) => {
        const currentState = gameStateRef.current;
        if (!currentState) return;

        const moveAction: MoveAction = {
            type: actionPayload.type,
            row: actionPayload.row,
            col: actionPayload.col,
            player: actionPayload.player,
        };

        if (!currentState.players.includes(moveAction.player) && actionPayload.senderId) {
            moveAction.player = actionPayload.senderId;
        }

        // Reject moves from removed players
        if (currentState.removedPlayers.includes(moveAction.player)) return;

        const nextState = Engine.processMove(currentState, moveAction);
        if (nextState) {
            setGameState(nextState);
            broadcastState(nextState);
        }
    }, [broadcastState]);

    const handlePlayerLeft = useCallback((payload: any) => {
        const currentState = gameStateRef.current;
        if (!currentState) return;

        const leavingPlayerId = payload.senderId || payload.playerId;
        if (!leavingPlayerId) return;

        const nextState = Engine.handlePlayerLeave(currentState, leavingPlayerId);
        setGameState(nextState);
        broadcastState(nextState);
    }, [broadcastState]);

    // Initial Setup
    useEffect(() => {
        const handleMessage = (msg: any) => {
            if (msg.payload?.subType === 'STATE_UPDATE') {
                setGameState(msg.payload.state);
            } else if (msg.payload?.subType === 'ACTION' && isHost) {
                handleClientAction({ ...msg.payload, senderId: msg.senderId || msg.payload.senderId });
            } else if (msg.payload?.subType === 'PLAYER_LEFT' && isHost) {
                handlePlayerLeft({ ...msg.payload, senderId: msg.senderId || msg.payload.senderId });
            } else if (msg.payload?.subType === 'GAME_ENDED') {
                Alert.alert(
                    'Game Ended',
                    msg.payload.reason || 'The host has ended the game.',
                    [{ text: 'OK', onPress: () => navigation.goBack() }],
                    { cancelable: false }
                );
            }
        };

        registerGameHandler(MESSAGE_TYPES.DOTS_AND_BOXES, handleMessage);

        if (isHost && !gameStateRef.current) {
            const initial = Engine.createInitialState(playerIds);
            setGameState(initial);
            broadcastState(initial);
        }

        return () => {
            unregisterGameHandler(MESSAGE_TYPES.DOTS_AND_BOXES);
        };
    }, [isHost, handleClientAction, handlePlayerLeft, broadcastState]);

    const handleLinePress = (action: MoveAction) => {
        if (!gameState) return;
        if (gameState.winner) return; // Game over

        const currentPlayerId = gameState.players[gameState.currentTurnIndex];
        if (currentPlayerId !== deviceId) return;

        // Don't allow removed players to play
        if (gameState.removedPlayers.includes(deviceId)) return;

        if (isHost) {
            const nextState = Engine.processMove(gameState, action);
            if (nextState) {
                setGameState(nextState);
                broadcastState(nextState);
            }
        } else {
            const actionMsg = createMessage(MESSAGE_TYPES.DOTS_AND_BOXES, {
                subType: 'ACTION',
                ...action,
                player: deviceId,
                senderId: deviceId,
            });
            sendGameMessage(actionMsg);
        }
    };

    const handleExit = () => {
        setShowExitModal(false);

        if (isHost) {
            // Host exits → end game for everyone
            const endMsg = createMessage(MESSAGE_TYPES.DOTS_AND_BOXES, {
                subType: 'GAME_ENDED',
                reason: 'The host has left the game.',
            });
            sendGameMessage(endMsg);
        } else {
            // Client exits → notify host to remove this player
            const leftMsg = createMessage(MESSAGE_TYPES.DOTS_AND_BOXES, {
                subType: 'PLAYER_LEFT',
                playerId: deviceId,
                senderId: deviceId,
            });
            sendGameMessage(leftMsg);
        }

        navigation.goBack();
    };

    if (!gameState) {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
                <View style={styles.loadingContainer}>
                    <Text style={{ color: theme.text.primary, fontSize: typography.sizes.lg }}>Loading Game...</Text>
                </View>
            </SafeAreaView>
        );
    }

    const currentPlayerId = gameState.players[gameState.currentTurnIndex];
    const isMyTurn = currentPlayerId === deviceId;
    const amIRemoved = gameState.removedPlayers.includes(deviceId);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => setShowExitModal(true)} style={styles.closeButton}>
                    <Text style={{ fontSize: typography.sizes.xl, color: theme.text.primary }}>✖</Text>
                </TouchableOpacity>
                <View style={[styles.turnPill, {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                }]}>
                    <Text style={[styles.turnText, { color: isMyTurn ? theme.primary : theme.text.secondary }]}>
                        {gameState.winner
                            ? `WINNER: ${gameState.winner.toUpperCase()}`
                            : amIRemoved
                                ? "YOU LEFT THE GAME"
                                : isMyTurn ? "YOUR TURN" : "WAITING FOR OPPONENT"}
                    </Text>
                </View>
                <View style={{ width: 44 }} />
            </View>

            {/* Score Bar */}
            <View style={styles.scoreBar}>
                {gameState.players.map((pId) => {
                    const displayName = playerNames?.[pId] || pId.slice(0, 6);
                    const isRemoved = gameState.removedPlayers.includes(pId);
                    return (
                        <View key={pId} style={[
                            styles.scoreCard,
                            {
                                backgroundColor: theme.surface,
                                borderColor: gameState.playerColors[pId],
                                borderWidth: currentPlayerId === pId && !isRemoved ? 2 : 1,
                                transform: [{ scale: currentPlayerId === pId && !isRemoved ? 1.05 : 1 }],
                                opacity: isRemoved ? 0.4 : 1,
                            }
                        ]}>
                            <View style={[styles.colorDot, { backgroundColor: gameState.playerColors[pId] }]} />
                            <Text
                                style={[styles.playerNameText, { color: theme.text.secondary }]}
                                numberOfLines={1}
                            >
                                {isRemoved ? 'Left' : displayName}
                            </Text>
                            <Text style={[styles.scoreText, { color: theme.text.primary }]}>
                                {gameState.scores[pId] || 0}
                            </Text>
                        </View>
                    );
                })}
            </View>

            {/* Board Container */}
            <View style={styles.boardWrapper}>
                <View style={[styles.boardPanel, {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                }, shadows.md]}>
                    <Board
                        gameState={gameState}
                        onLinePress={handleLinePress}
                        myPlayerId={deviceId}
                    />
                </View>
            </View>

            {/* Exit Confirmation Modal */}
            <Modal visible={showExitModal} transparent animationType="fade">
                <View style={[styles.modalBg, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
                    <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Leave Game?</Text>
                        <Text style={[styles.modalText, { color: theme.text.secondary }]}>
                            {isHost
                                ? 'As the host, leaving will end the game for all players.'
                                : 'The game will continue without you. Your lines and boxes will remain.'}
                        </Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                onPress={() => setShowExitModal(false)}
                                style={[styles.modalBtn, { backgroundColor: theme.surfaceSecondary }]}
                            >
                                <Text style={{ color: theme.text.primary, fontWeight: typography.weights.medium }}>Stay</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleExit}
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
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.md,
    },
    closeButton: {
        padding: spacing.sm,
    },
    turnPill: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 25,
        borderWidth: 1,
        ...shadows.sm,
    },
    turnText: {
        fontWeight: typography.weights.bold,
        fontSize: typography.sizes.sm,
        letterSpacing: 1.2,
    },
    scoreBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: spacing.md,
        marginVertical: spacing.md,
    },
    scoreCard: {
        padding: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: 14,
        alignItems: 'center',
        minWidth: 70,
        ...shadows.sm,
    },
    colorDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginBottom: 2,
    },
    playerNameText: {
        fontSize: typography.sizes.xs,
        marginBottom: 2,
        maxWidth: 60,
    },
    scoreText: {
        fontWeight: typography.weights.bold,
        fontSize: typography.sizes.md,
    },
    boardWrapper: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.md,
    },
    boardPanel: {
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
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

export default DotsAndBoxesScreen;
