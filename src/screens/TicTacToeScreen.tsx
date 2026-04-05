import React, { useEffect, useState, useRef } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Modal,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    BackHandler,
} from 'react-native';
import { NavigationProp } from '../types';
import { useBluetooth } from '../context/BluetoothContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';
import {
    createTicTacToeMove,
    createTicTacToeSymbolSelect,
    createTicTacToeResetRequest,
    createTicTacToeResetResponse,
    createGameReady,
    createGameReadyAck,
    createGameExit,
    MESSAGE_TYPES,
} from '../utils/MessageProtocol';
import bluetoothService from '../services/BluetoothService';

type Player = 'X' | 'O' | null;
type GameState = 'WAITING_FOR_OPPONENT' | 'SELECTING' | 'PLAYING' | 'GAME_OVER';

export default function TicTacToeScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { isConnected } = useBluetooth();
    const { theme, isDark } = useTheme();
    const [gameState, setGameState] = useState<GameState>('WAITING_FOR_OPPONENT');
    const [opponentReady, setOpponentReady] = useState(false);
    const [board, setBoard] = useState<Player[][]>([
        [null, null, null],
        [null, null, null],
        [null, null, null],
    ]);
    const [mySymbol, setMySymbol] = useState<'X' | 'O' | null>(null);
    const [isMyTurn, setIsMyTurn] = useState(false);
    const [winner, setWinner] = useState<Player | 'Draw' | null>(null);
    const [scores, setScores] = useState({ me: 0, opponent: 0 });
    const [selectionTimer, setSelectionTimer] = useState(3);
    const [showResetRequest, setShowResetRequest] = useState(false);
    const [waitingForResetResponse, setWaitingForResetResponse] = useState(false);
    const [showResetRejected, setShowResetRejected] = useState(false);
    const [showOpponentLeft, setShowOpponentLeft] = useState(false);
    const [showExitConfirmation, setShowExitConfirmation] = useState(false);

    const fadeAnim = useRef(new Animated.Value(0)).current;

    // Send game ready on mount and handle transition to SELECTING
    useEffect(() => {
        if (isConnected && gameState === 'WAITING_FOR_OPPONENT') {
            // Send game ready notification
            const sendReady = async () => {
                try {
                    const msg = createGameReady('tictactoe');
                    await bluetoothService.sendString(msg);
                } catch (e) {
                    console.error('Failed to send game ready', e);
                }
            };
            sendReady();
        }
    }, [isConnected, gameState]);

    // Transition to SELECTING when opponent is ready
    useEffect(() => {
        if (opponentReady && gameState === 'WAITING_FOR_OPPONENT') {
            setGameState('SELECTING');
        }
    }, [opponentReady, gameState]);

    // Selection Timer - only runs in SELECTING state
    useEffect(() => {
        if (gameState === 'SELECTING' && selectionTimer > 0) {
            const timer = setTimeout(() => setSelectionTimer(selectionTimer - 1), 1000);
            return () => clearTimeout(timer);
        } else if (gameState === 'SELECTING' && selectionTimer === 0 && !mySymbol) {
            const randomSymbol = Math.random() > 0.5 ? 'X' : 'O';
            handleSymbolSelect(randomSymbol);
        }
    }, [gameState, selectionTimer, mySymbol]);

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

    // Message Handler
    useEffect(() => {
        bluetoothService.setMessageHandler(MESSAGE_TYPES.TICTACTOE, (message: any) => {
            const action = message?.payload?.action;

            if (action === 'game_ready') {
                // If we get a game_ready and we are NOT in WAITING_FOR_OPPONENT, it means
                // opponent restarted or re-joined. We must reset to sync.
                if (gameState !== 'WAITING_FOR_OPPONENT') {
                    setGameState('WAITING_FOR_OPPONENT');
                    setBoard([
                        [null, null, null],
                        [null, null, null],
                        [null, null, null],
                    ]);
                    setMySymbol(null);
                    setWinner(null);
                    setOpponentReady(false);
                }

                // Opponent opened the game - send ack and mark them as ready
                setOpponentReady(true);
                const sendAck = async () => {
                    try {
                        const msg = createGameReadyAck('tictactoe');
                        await bluetoothService.sendString(msg);
                    } catch (e) {
                        console.error('Failed to send game ready ack', e);
                    }
                };
                sendAck();
            } else if (action === 'game_ready_ack') {
                // Got acknowledgment - opponent is ready
                setOpponentReady(true);
            } else if (action === 'symbol_select') {
                const theirSymbol = message.payload.symbol;
                const myNewSymbol = theirSymbol === 'X' ? 'O' : 'X';
                setMySymbol(myNewSymbol);
                setIsMyTurn(theirSymbol === 'O');
                setGameState('PLAYING');
            } else if (action === 'move') {
                const { row, col, player } = message.payload;
                handleOpponentMove(row, col, player);
            } else if (action === 'reset_request') {
                setShowResetRequest(true);
            } else if (action === 'reset_response') {
                setWaitingForResetResponse(false);
                if (message.payload.accept) {
                    resetGameState();
                } else {
                    setShowResetRejected(true);
                    setTimeout(() => setShowResetRejected(false), 2000);
                }
            } else if (action === 'game_exit') {
                setShowOpponentLeft(true);
                setTimeout(() => {
                    navigation.goBack && navigation.goBack();
                }, 2000);
            }
        });

        return () => {
            bluetoothService.setMessageHandler(MESSAGE_TYPES.TICTACTOE, () => { });
        };
    }, []);

    // Auto-reset on game over - start new round keeping same symbols
    useEffect(() => {
        if (winner) {
            setGameState('GAME_OVER');

            if (winner === mySymbol) {
                setScores(prev => ({ ...prev, me: prev.me + 1 }));
            } else if (winner !== 'Draw') {
                setScores(prev => ({ ...prev, opponent: prev.opponent + 1 }));
            }

            const timer = setTimeout(() => {
                // Start new round - keep symbols, just reset board
                startNewRound();
            }, 2500);

            return () => clearTimeout(timer);
        }
    }, [winner, mySymbol]);

    // Fade-in animation
    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
        }).start();
    }, []);

    const handleSymbolSelect = async (symbol: 'X' | 'O') => {
        if (mySymbol) return;

        setMySymbol(symbol);
        setIsMyTurn(symbol === 'X');
        setGameState('PLAYING');

        try {
            const msg = createTicTacToeSymbolSelect(symbol);
            await bluetoothService.sendString(msg);
        } catch (e) {
            console.error('Failed to send symbol selection', e);
        }
    };

    // Start new round - keeps symbols, resets board
    // X always goes first in each round
    const startNewRound = () => {
        setBoard([
            [null, null, null],
            [null, null, null],
            [null, null, null],
        ]);
        setWinner(null);
        setGameState('PLAYING');
        // X always goes first - set turn based on current symbol
        setIsMyTurn(mySymbol === 'X');
    };

    // Full reset - clears everything including symbols
    const resetGameState = () => {
        setBoard([
            [null, null, null],
            [null, null, null],
            [null, null, null],
        ]);
        setWinner(null);
        setGameState('SELECTING');
        setMySymbol(null);
        setIsMyTurn(false);
        setSelectionTimer(3);
        setShowResetRequest(false);
    };

    const handleResetRequest = async () => {
        if (gameState === 'GAME_OVER') {
            // During game over, just start new round
            startNewRound();
            return;
        }

        try {
            const msg = createTicTacToeResetRequest();
            await bluetoothService.sendString(msg);
            setWaitingForResetResponse(true);
        } catch (e) {
            console.error('Failed to send reset request', e);
        }
    };

    const handleResetResponse = async (accept: boolean) => {
        setShowResetRequest(false);

        try {
            const msg = createTicTacToeResetResponse(accept);
            await bluetoothService.sendString(msg);

            if (accept) {
                resetGameState();
            }
        } catch (e) {
            console.error('Failed to send reset response', e);
        }
    };

    const handleExitConfirm = async () => {
        setShowExitConfirmation(false);
        try {
            const msg = createGameExit('tictactoe');
            await bluetoothService.sendString(msg);
        } catch (e) {
            console.error('Failed to send exit message', e);
        }
        navigation.goBack && navigation.goBack();
    };

    const checkWinner = (currentBoard: Player[][]) => {
        for (let i = 0; i < 3; i++) {
            if (currentBoard[i][0] && currentBoard[i][0] === currentBoard[i][1] && currentBoard[i][0] === currentBoard[i][2])
                return currentBoard[i][0];
            if (currentBoard[0][i] && currentBoard[0][i] === currentBoard[1][i] && currentBoard[0][i] === currentBoard[2][i])
                return currentBoard[0][i];
        }
        if (currentBoard[0][0] && currentBoard[0][0] === currentBoard[1][1] && currentBoard[0][0] === currentBoard[2][2])
            return currentBoard[0][0];
        if (currentBoard[0][2] && currentBoard[0][2] === currentBoard[1][1] && currentBoard[0][2] === currentBoard[2][0])
            return currentBoard[0][2];

        if (currentBoard.flat().every(cell => cell !== null)) return 'Draw';

        return null;
    };

    const handlePress = async (row: number, col: number) => {
        if (!isConnected) {
            Alert.alert('Error', 'Not connected to a device');
            return;
        }
        if (board[row][col] !== null || winner || !isMyTurn || !mySymbol) return;

        const newBoard = board.map(r => [...r]);
        newBoard[row][col] = mySymbol;
        setBoard(newBoard);
        setIsMyTurn(false);

        const matchResult = checkWinner(newBoard);
        if (matchResult) setWinner(matchResult);

        try {
            const msg = createTicTacToeMove(row, col, mySymbol);
            await bluetoothService.sendString(msg);
        } catch (e) {
            console.error(e);
        }
    };

    const handleOpponentMove = (row: number, col: number, player: string) => {
        setBoard(prev => {
            const newBoard = prev.map(r => [...r]);
            newBoard[row][col] = player as Player;

            const matchResult = checkWinner(newBoard);
            if (matchResult) setWinner(matchResult);

            return newBoard;
        });
        setIsMyTurn(true);
    };

    const styles = createStyles(theme, isDark);

    const renderCell = (row: number, col: number) => (
        <TouchableOpacity
            key={`${row}-${col}`}
            style={[
                styles.cell,
                board[row][col] && styles.cellFilled,
            ]}
            onPress={() => handlePress(row, col)}
            disabled={!!board[row][col] || !!winner || !isMyTurn || gameState !== 'PLAYING'}
            activeOpacity={0.7}>
            <Text style={[
                styles.cellText,
                board[row][col] === 'X' ? styles.xText : styles.oText
            ]}>
                {board[row][col]}
            </Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.safeArea}>
            <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => setShowExitConfirmation(true)}
                        style={styles.backButton}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>
                    <Text style={styles.title}>Tic Tac Toe</Text>
                </View>

                {/* Scoreboard */}
                <View style={styles.scoreboard}>
                    <View style={styles.scoreItem}>
                        <Text style={styles.scoreLabel}>
                            You {mySymbol ? `(${mySymbol})` : ''}
                        </Text>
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

                {/* Status */}
                <View style={styles.statusContainer}>
                    {winner ? (
                        <View style={[
                            styles.statusBadge,
                            winner === mySymbol ? styles.statusWin :
                                winner === 'Draw' ? styles.statusDraw : styles.statusLose
                        ]}>
                            <Text style={styles.statusText}>
                                {winner === 'Draw' ? "It's a Draw!" : winner === mySymbol ? 'You Win! 🎉' : 'You Lose'}
                            </Text>
                        </View>
                    ) : gameState === 'SELECTING' ? (
                        <Text style={styles.turnText}>Select your symbol...</Text>
                    ) : (
                        <View style={[styles.turnBadge, isMyTurn && styles.turnBadgeActive]}>
                            <Text style={[styles.turnBadgeText, isMyTurn && styles.turnBadgeTextActive]}>
                                {isMyTurn ? '👉 Your Turn' : "Opponent's Turn"}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Board */}
                <View style={styles.boardContainer}>
                    <View style={styles.board}>
                        <View style={styles.row}>
                            {renderCell(0, 0)}
                            {renderCell(0, 1)}
                            {renderCell(0, 2)}
                        </View>
                        <View style={styles.row}>
                            {renderCell(1, 0)}
                            {renderCell(1, 1)}
                            {renderCell(1, 2)}
                        </View>
                        <View style={styles.row}>
                            {renderCell(2, 0)}
                            {renderCell(2, 1)}
                            {renderCell(2, 2)}
                        </View>
                    </View>
                </View>

                {/* Reset Button */}
                <TouchableOpacity
                    style={styles.resetButton}
                    onPress={handleResetRequest}
                    activeOpacity={0.7}>
                    <Text style={styles.resetButtonText}>Reset Game</Text>
                </TouchableOpacity>
            </Animated.View>

            {/* Waiting for Opponent Modal */}
            <Modal visible={gameState === 'WAITING_FOR_OPPONENT'} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalIcon}>
                            <ActivityIndicator size="large" color={theme.primary} />
                        </View>
                        <Text style={styles.modalTitle}>Waiting for Opponent</Text>
                        <Text style={styles.waitingMessage}>
                            Ask your friend to open Tic Tac Toe on their device
                        </Text>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => navigation.navigate('Games')}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Symbol Selection Modal */}
            <Modal visible={gameState === 'SELECTING' && !mySymbol} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Choose Your Side</Text>
                        <View style={styles.timerContainer}>
                            <Text style={styles.timerText}>{selectionTimer}</Text>
                            <Text style={styles.timerLabel}>seconds</Text>
                        </View>
                        <View style={styles.symbolButtons}>
                            <TouchableOpacity
                                style={[styles.symbolButton, { backgroundColor: theme.primary }]}
                                onPress={() => handleSymbolSelect('X')}>
                                <Text style={styles.symbolButtonText}>X</Text>
                                <Text style={styles.symbolSubtext}>Goes first</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.symbolButton, { backgroundColor: theme.error }]}
                                onPress={() => handleSymbolSelect('O')}>
                                <Text style={styles.symbolButtonText}>O</Text>
                                <Text style={styles.symbolSubtext}>Goes second</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Reset Request Modal */}
            <Modal visible={showResetRequest} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalIcon}>
                            <Text style={styles.modalIconText}>🔄</Text>
                        </View>
                        <Text style={styles.modalTitle}>Reset Request</Text>
                        <Text style={styles.modalMessage}>
                            Opponent wants to reset the game. Accept?
                        </Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.rejectButton}
                                onPress={() => handleResetResponse(false)}>
                                <Text style={styles.rejectButtonText}>Reject</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.acceptButton}
                                onPress={() => handleResetResponse(true)}>
                                <Text style={styles.acceptButtonText}>Accept</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Waiting for Reset Approval Modal */}
            <Modal visible={waitingForResetResponse} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalIcon}>
                            <ActivityIndicator size="large" color={theme.primary} />
                        </View>
                        <Text style={styles.modalTitle}>Reset Requested</Text>
                        <Text style={styles.waitingMessage}>
                            Waiting for opponent approval...
                        </Text>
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
            {/* Reset Rejected Modal */}
            <Modal visible={showResetRejected} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={[styles.modalIcon, { backgroundColor: theme.error + '20' }]}>
                            <Text style={styles.modalIconText}>❌</Text>
                        </View>
                        <Text style={styles.modalTitle}>Reset Rejected</Text>
                        <Text style={styles.modalMessage}>
                            Opponent declined to reset.
                        </Text>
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
        alignItems: 'center',
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignSelf: 'stretch',
        alignItems: 'center',
        marginBottom: spacing.lg,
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
    statusContainer: {
        marginBottom: spacing.lg,
        alignItems: 'center',
    },
    turnText: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
    },
    turnBadge: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
    },
    turnBadgeActive: {
        backgroundColor: theme.primary + '20',
    },
    turnBadgeText: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
    },
    turnBadgeTextActive: {
        color: theme.primary,
    },
    statusBadge: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
    },
    statusWin: {
        backgroundColor: theme.success + '20',
    },
    statusLose: {
        backgroundColor: theme.error + '20',
    },
    statusDraw: {
        backgroundColor: theme.warning + '20',
    },
    statusText: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
    },
    boardContainer: {
        padding: spacing.sm,
    },
    board: {
        backgroundColor: theme.surface,
        padding: spacing.md,
        borderRadius: borderRadius.xxl,
        gap: spacing.sm,
        ...shadows.lg,
    },
    row: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    cell: {
        width: 85,
        height: 85,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: borderRadius.lg,
    },
    cellFilled: {
        backgroundColor: theme.background,
    },
    cellText: {
        fontSize: 44,
        fontWeight: typography.weights.bold,
    },
    xText: {
        color: theme.primary,
    },
    oText: {
        color: theme.error,
    },
    resetButton: {
        marginTop: spacing.xl,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        backgroundColor: theme.surface,
        borderRadius: borderRadius.full,
        borderWidth: 1,
        borderColor: theme.border,
        ...shadows.sm,
    },
    resetButtonText: {
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
        fontSize: typography.sizes.md,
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
    timerContainer: {
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    timerText: {
        fontSize: typography.sizes.hero,
        fontWeight: typography.weights.bold,
        color: theme.primary,
    },
    timerLabel: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
    },
    modalMessage: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
    symbolButtons: {
        flexDirection: 'row',
        gap: spacing.md,
        width: '100%',
    },
    symbolButton: {
        flex: 1,
        paddingVertical: spacing.xl,
        borderRadius: borderRadius.xl,
        alignItems: 'center',
    },
    symbolButtonText: {
        fontSize: 48,
        fontWeight: typography.weights.bold,
        color: '#FFFFFF',
    },
    symbolSubtext: {
        fontSize: typography.sizes.xs,
        color: 'rgba(255,255,255,0.8)',
        marginTop: spacing.xs,
    },
    modalActions: {
        flexDirection: 'row',
        gap: spacing.md,
        width: '100%',
    },
    acceptButton: {
        flex: 1,
        backgroundColor: theme.success,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        alignItems: 'center',
    },
    acceptButtonText: {
        color: '#FFFFFF',
        fontWeight: typography.weights.semibold,
    },
    rejectButton: {
        flex: 1,
        backgroundColor: theme.surfaceSecondary,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        alignItems: 'center',
    },
    rejectButtonText: {
        color: theme.text.secondary,
        fontWeight: typography.weights.semibold,
    },
    waitingMessage: {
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
});
