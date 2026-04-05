import React from 'react';
import {
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { NavigationProp } from '../types';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

export default function GamesScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { theme, isDark } = useTheme();
    const styles = createStyles(theme, isDark);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.navigate('Home')}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Games</Text>
                </View>

                <View style={styles.content}>
                    <Text style={styles.subtitle}>Choose a game to play with your peer</Text>

                    {/* Tic Tac Toe Card */}
                    <TouchableOpacity
                        style={styles.gameCard}
                        onPress={() => navigation.navigate('TicTacToe')}
                        activeOpacity={0.7}>
                        <View style={[styles.gameIconContainer, { backgroundColor: theme.primary + '15' }]}>
                            <Text style={styles.gameIcon}>⭕❌</Text>
                        </View>
                        <View style={styles.gameInfo}>
                            <Text style={styles.gameTitle}>Tic Tac Toe</Text>
                            <Text style={styles.gameDescription}>Classic 3×3 strategy game</Text>
                        </View>
                        <View style={styles.playButton}>
                            <Text style={styles.playButtonText}>Play</Text>
                        </View>
                    </TouchableOpacity>

                    {/* Rock Paper Scissors Card */}
                    <TouchableOpacity
                        style={styles.gameCard}
                        onPress={() => navigation.navigate('RPS')}
                        activeOpacity={0.7}>
                        <View style={[styles.gameIconContainer, { backgroundColor: theme.secondary + '15' }]}>
                            <Text style={styles.gameIcon}>✂️</Text>
                        </View>
                        <View style={styles.gameInfo}>
                            <Text style={styles.gameTitle}>Rock Paper Scissors</Text>
                            <Text style={styles.gameDescription}>Quick luck-based duel</Text>
                        </View>
                        <View style={styles.playButton}>
                            <Text style={styles.playButtonText}>Play</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: theme.background,
    },
    container: {
        flex: 1,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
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
    headerTitle: {
        fontSize: typography.sizes.xxl,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
    },
    content: {
        flex: 1,
    },
    subtitle: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        marginBottom: spacing.xl,
    },
    gameCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surface,
        padding: spacing.lg,
        borderRadius: borderRadius.xl,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: theme.border,
        ...shadows.sm,
    },
    gameCardDisabled: {
        opacity: 0.6,
    },
    gameIconContainer: {
        width: 56,
        height: 56,
        borderRadius: borderRadius.lg,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    gameIcon: {
        fontSize: 24,
    },
    gameInfo: {
        flex: 1,
    },
    gameTitle: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
        marginBottom: 4,
    },
    gameDescription: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
    },
    playButton: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
    },
    playButtonDisabled: {
        backgroundColor: theme.surfaceSecondary,
    },
    playButtonText: {
        fontSize: typography.sizes.sm,
        fontWeight: typography.weights.semibold,
        color: '#FFFFFF',
    },
    textDisabled: {
        color: theme.text.tertiary,
    },
});
