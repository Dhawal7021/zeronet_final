import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    Animated,
    BackHandler,
} from 'react-native';
import { NavigationProp } from '../types';
import { useBluetooth } from '../context/BluetoothContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';
import { createRPSMove, createGameReady, createGameReadyAck, createGameExit, MESSAGE_TYPES } from '../utils/MessageProtocol';
import bluetoothService from '../services/BluetoothService';

type Move = 'rock' | 'paper' | 'scissors' | null;

export default function RPSScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { isConnected } = useBluetooth();
    const { theme, isDark } = useTheme();
    const [waitingForOpponent, setWaitingForOpponent] = useState(true);
    const [opponentReady, setOpponentReady] = useState(false);
    const [myMove, setMyMove] = useState<Move>(null);
    const [opponentMove, setOpponentMove] = useState<Move>(null);
    const [result, setResult] = useState<string | null>(null);
    const [scores, setScores] = useState({ me: 0, opponent: 0 });
    const [showExitConfirmation, setShowExitConfirmation] = useState(false);
    const [showOpponentLeft, setShowOpponentLeft] = useState(false);
    const [scaleAnim] = useState(new Animated.Value(1));

    // Send game ready on mount
    useEffect(() => {
        if (isConnected && waitingForOpponent) {
            const sendReady = async () => {
                try {
                    const msg = createGameReady('rps');
                    await bluetoothService.sendString(msg);
                } catch (e) {
                    console.error('Failed to send game ready', e);
                }
            };
            sendReady();
        }
    }, [isConnected, waitingForOpponent]);

    // Transition when opponent is ready
    useEffect(() => {
        if (opponentReady && waitingForOpponent) {
            setWaitingForOpponent(false);
        }
    }, [opponentReady, waitingForOpponent]);

    // Handle Android Back Button
    useEffect(() => {
        const backAction = () => {
            setShowExitConfirmation(true);
            return true;
        };

        const backHandler = BackHandler.addEventListener(
            'hardwareBackPress',
            backAction,
        );

        return () => backHandler.remove();
    }, []);

    useEffect(() => {
        bluetoothService.setMessageHandler(MESSAGE_TYPES.RPS, (message: any) => {
            const action = message?.payload?.action;

            if (action === 'game_ready') {
                // Sync: If opponent restarts, reset our state
                setMyMove(null);
                setOpponentMove(null);
                setResult(null);

                setOpponentReady(true);
                const sendAck = async () => {
                    try {
                        const msg = createGameReadyAck('rps');
                        await bluetoothService.sendString(msg);
                    } catch (e) {
                        console.error('Failed to send game ready ack', e);
                    }
                };
                sendAck();
            } else if (action === 'game_ready_ack') {
                setOpponentReady(true);
            } else if (action === 'move') {
                setOpponentMove(message.payload.move);
            } else if (action === 'reset') {
                resetGame(false);
            } else if (action === 'game_exit') {
                setShowOpponentLeft(true);
                setTimeout(() => {
                    navigation.goBack && navigation.goBack();
                }, 2000);
            }
        });

        return () => {
            bluetoothService.setMessageHandler(MESSAGE_TYPES.RPS, () => { });
        };
    }, []);

    useEffect(() => {
        if (myMove && opponentMove) {
            determineWinner(myMove, opponentMove);
        }
    }, [myMove, opponentMove]);

    const determineWinner = (p1: string, p2: string) => {
        let resultMsg = '';
        if (p1 === p2) {
            resultMsg = "It's a Draw!";
        } else if (
            (p1 === 'rock' && p2 === 'scissors') ||
            (p1 === 'paper' && p2 === 'rock') ||
            (p1 === 'scissors' && p2 === 'paper')
        ) {
            resultMsg = "You Win! 🎉";
            setScores(prev => ({ ...prev, me: prev.me + 1 }));
        } else {
            resultMsg = "You Lose";
            setScores(prev => ({ ...prev, opponent: prev.opponent + 1 }));
        }
        setResult(resultMsg);

        // Auto reset after 2.5 seconds
        setTimeout(() => {
            resetGame(false);
        }, 2500);
    };

    const handleMove = async (move: Move) => {
        if (!isConnected || myMove) return;

        // Animate button press
        Animated.sequence([
            Animated.timing(scaleAnim, { toValue: 0.9, duration: 100, useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
        ]).start();

        setMyMove(move);
        try {
            const msg = createRPSMove(move as string);
            await bluetoothService.sendString(msg);
        } catch (e) {
            console.error(e);
        }
    };

    const handleExitConfirm = async () => {
        setShowExitConfirmation(false);
        try {
            const msg = createGameExit('rps');
            await bluetoothService.sendString(msg);
        } catch (e) {
            console.error('Failed to send exit message', e);
        }
        navigation.goBack && navigation.goBack();
    };

    const resetGame = (notify: boolean) => {
        setMyMove(null);
        setOpponentMove(null);
        setResult(null);
    };

    const getEmoji = (move: Move) => {
        switch (move) {
            case 'rock': return '✊';
            case 'paper': return '✋';
            case 'scissors': return '✌️';
            default: return '?';
        }
    };

    const styles = createStyles(theme, isDark);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => setShowExitConfirmation(true)}
                        style={styles.backButton}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>
                    <Text style={styles.title}>Rock Paper Scissors</Text>
                </View>

                {/* Scoreboard */}
                <View style={styles.scoreboard}>
                    <View style={styles.scoreItem}>
                        <Text style={styles.scoreLabel}>You</Text>
                        <Text style={[styles.scoreValue, { color: theme.primary }]}>
                            {scores.me}
                        </Text>
                    </View>
                    <View style={styles.scoreDivider}>
                        <Text style={styles.scoreDividerText}>:</Text>
                    </View>
                    <View style={styles.scoreItem}>
                        <Text style={styles.scoreLabel}>Opponent</Text>
                        <Text style={[styles.scoreValue, { color: theme.error }]}>
                            {scores.opponent}
                        </Text>
                    </View>
                </View>

                {/* Arena */}
                <View style={styles.arena}>
                    {/* Player Side */}
                    <View style={styles.playerSection}>
                        <Text style={styles.playerLabel}>You</Text>
                        <View style={[styles.moveCard, myMove && styles.moveCardSelected]}>
                            <Text style={styles.moveEmoji}>
                                {myMove ? getEmoji(myMove) : '🤔'}
                            </Text>
                        </View>
                        {myMove && <Text style={styles.moveLabel}>{myMove}</Text>}
                    </View>

                    {/* VS Divider */}
                    <View style={styles.vsDivider}>
                        <View style={styles.vsCircle}>
                            <Text style={styles.vsText}>VS</Text>
                        </View>
                    </View>

                    {/* Opponent Side */}
                    <View style={styles.playerSection}>
                        <Text style={styles.playerLabel}>Opponent</Text>
                        <View style={[styles.moveCard, opponentMove && result && styles.moveCardSelected]}>
                            <Text style={styles.moveEmoji}>
                                {opponentMove && result
                                    ? getEmoji(opponentMove)
                                    : opponentMove
                                        ? '✅'
                                        : '🤔'}
                            </Text>
                        </View>
                        {opponentMove && result && <Text style={styles.moveLabel}>{opponentMove}</Text>}
                    </View>
                </View>

                {/* Result */}
                {result && (
                    <View style={styles.resultContainer}>
                        <Text style={[
                            styles.resultText,
                            result.includes('Win') && styles.resultWin,
                            result.includes('Lose') && styles.resultLose,
                            result.includes('Draw') && styles.resultDraw,
                        ]}>
                            {result}
                        </Text>
                    </View>
                )}

                {/* Controls */}
                {!myMove && (
                    <View style={styles.controls}>
                        <Text style={styles.chooseText}>Choose your move</Text>
                        <View style={styles.moveButtons}>
                            <TouchableOpacity
                                style={styles.controlButton}
                                onPress={() => handleMove('rock')}
                                activeOpacity={0.7}>
                                <Text style={styles.controlEmoji}>✊</Text>
                                <Text style={styles.controlLabel}>Rock</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.controlButton}
                                onPress={() => handleMove('paper')}
                                activeOpacity={0.7}>
                                <Text style={styles.controlEmoji}>✋</Text>
                                <Text style={styles.controlLabel}>Paper</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.controlButton}
                                onPress={() => handleMove('scissors')}
                                activeOpacity={0.7}>
                                <Text style={styles.controlEmoji}>✌️</Text>
                                <Text style={styles.controlLabel}>Scissors</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* Waiting State */}
                {myMove && !result && (
                    <View style={styles.waitingContainer}>
                        <Text style={styles.waitingText}>Waiting for opponent...</Text>
                    </View>
                )}
            </View>

            {/* Waiting for Opponent Modal */}
            <Modal visible={waitingForOpponent} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalIcon}>
                            <ActivityIndicator size="large" color={theme.primary} />
                        </View>
                        <Text style={styles.modalTitle}>Waiting for Opponent</Text>
                        <Text style={styles.modalMessage}>
                            Ask your friend to open Rock Paper Scissors on their device
                        </Text>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => navigation.navigate('Games')}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Exit Confirmation Modal */}
            <Modal visible={showExitConfirmation} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Exit Game?</Text>
                        <Text style={styles.modalMessage}>
                            Your opponent will be notified and the game will end.
                        </Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.cancelButton}
                                onPress={() => setShowExitConfirmation(false)}>
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.acceptButton, { backgroundColor: theme.error }]}
                                onPress={handleExitConfirm}>
                                <Text style={styles.acceptButtonText}>Exit</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
            {/* Opponent Left Modal */}
            <Modal visible={showOpponentLeft} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={[styles.modalIcon, { backgroundColor: theme.error + '20' }]}>
                            <Text style={styles.modalIconText}>👋</Text>
                        </View>
                        <Text style={styles.modalTitle}>Game Over</Text>
                        <Text style={styles.modalMessage}>
                            Opponent has left the game.
                        </Text>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: theme.background,
    },
    container: {
        padding: spacing.lg,
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surface,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
        ...shadows.sm,
    },
    backButtonText: {
        fontSize: 20,
        color: theme.text.primary,
        fontWeight: typography.weights.medium,
    },
    title: {
        fontSize: typography.sizes.xl,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
    },
    arena: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: spacing.xl,
        paddingHorizontal: spacing.sm,
    },
    playerSection: {
        alignItems: 'center',
        flex: 1,
    },
    playerLabel: {
        color: theme.text.secondary,
        fontSize: typography.sizes.sm,
        fontWeight: typography.weights.medium,
        marginBottom: spacing.md,
    },
    moveCard: {
        width: 90,
        height: 90,
        backgroundColor: theme.surface,
        borderRadius: borderRadius.xl,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: theme.border,
        ...shadows.md,
    },
    moveCardSelected: {
        borderColor: theme.primary,
        backgroundColor: theme.primary + '10',
    },
    moveEmoji: {
        fontSize: 40,
    },
    moveLabel: {
        marginTop: spacing.sm,
        fontSize: typography.sizes.sm,
        color: theme.text.primary,
        fontWeight: typography.weights.medium,
        textTransform: 'capitalize',
    },
    vsDivider: {
        paddingHorizontal: spacing.md,
    },
    vsCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    vsText: {
        color: theme.text.tertiary,
        fontWeight: typography.weights.black,
        fontSize: typography.sizes.md,
    },
    resultContainer: {
        marginTop: spacing.xxl,
        alignItems: 'center',
    },
    resultText: {
        fontSize: typography.sizes.display,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
        marginBottom: spacing.lg,
    },
    resultWin: {
        color: theme.success,
    },
    resultLose: {
        color: theme.error,
    },
    playAgainButton: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        backgroundColor: theme.primary,
        borderRadius: borderRadius.full,
        ...shadows.md,
    },
    playAgainText: {
        color: '#FFFFFF',
        fontWeight: typography.weights.semibold,
        fontSize: typography.sizes.md,
    },
    controls: {
        marginTop: 'auto',
        marginBottom: spacing.xl,
        alignItems: 'center',
    },
    chooseText: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        marginBottom: spacing.lg,
    },
    moveButtons: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: spacing.lg,
    },
    controlButton: {
        width: 85,
        height: 85,
        borderRadius: borderRadius.xl,
        backgroundColor: theme.surface,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.border,
        ...shadows.md,
    },
    controlEmoji: {
        fontSize: 32,
        marginBottom: spacing.xs,
    },
    controlLabel: {
        fontSize: typography.sizes.xs,
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
    },
    waitingContainer: {
        marginTop: spacing.xxl,
        alignItems: 'center',
    },
    waitingText: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: theme.overlay,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    modalCard: {
        backgroundColor: theme.surface,
        padding: spacing.xl,
        borderRadius: borderRadius.xxl,
        width: '100%',
        alignItems: 'center',
        ...shadows.xl,
    },
    modalIcon: {
        width: 64,
        height: 64,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    modalIconText: {
        fontSize: 28,
    },
    modalTitle: {
        fontSize: typography.sizes.xl,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
        textAlign: 'center',
        marginBottom: spacing.md,
    },
    modalMessage: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        textAlign: 'center',
        marginBottom: spacing.lg,
        lineHeight: 22,
    },
    cancelButton: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        backgroundColor: theme.surfaceSecondary,
        borderRadius: borderRadius.full,
    },
    cancelButtonText: {
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
        fontSize: typography.sizes.md,
    },
    scoreboard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.surface,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.xl,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: theme.border,
        ...shadows.sm,
    },
    scoreItem: {
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
    },
    scoreLabel: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
        marginBottom: spacing.xs,
    },
    scoreValue: {
        fontSize: typography.sizes.display,
        fontWeight: typography.weights.bold,
    },
    scoreDivider: {
        paddingHorizontal: spacing.md,
    },
    scoreDividerText: {
        fontSize: typography.sizes.xxl,
        color: theme.text.tertiary,
        fontWeight: typography.weights.bold,
    },
    resultDraw: {
        color: theme.warning,
    },
    modalActions: {
        flexDirection: 'row',
        gap: spacing.md,
        width: '100%',
        justifyContent: 'center',
    },
    acceptButton: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        backgroundColor: theme.success,
        borderRadius: borderRadius.full,
    },
    acceptButtonText: {
        color: '#FFFFFF',
        fontWeight: typography.weights.medium,
        fontSize: typography.sizes.md,
    },
});
