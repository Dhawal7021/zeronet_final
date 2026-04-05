import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { NavigationProp } from '../types';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

export default function MultiplayerGamesScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { theme } = useTheme();
    const styles = createStyles(theme);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack && navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <Text style={styles.title}>Multiplayer Games</Text>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                <Text style={styles.subtitle}>Play with up to 4 players via WiFi hotspot</Text>

                {/* Dots and Boxes Card */}
                <TouchableOpacity
                    style={styles.gameCard}
                    onPress={() => navigation.navigate('GroupModeSelection', {
                        context: 'game',
                        nextScreen: 'DotsAndBoxesLobby'
                    })}
                    activeOpacity={0.7}>
                    <View style={styles.gameIconContainer}>
                        <Text style={styles.gameIcon}>🔳</Text>
                    </View>
                    <View style={styles.gameInfo}>
                        <Text style={styles.gameTitle}>Dots & Boxes</Text>
                        <Text style={styles.gameDescription}>Strategic box-claiming game</Text>
                        <View style={styles.playerBadge}>
                            <Text style={styles.playerBadgeText}>2-4 Players</Text>
                        </View>
                    </View>
                    <View style={styles.playButton}>
                        <Text style={styles.playButtonText}>Play</Text>
                    </View>
                </TouchableOpacity>

                {/* Keeping Ludo as disabled/Coming Soon if you want, or just removing it. 
                    I will remove the specific Ludo reference as requested. */}

                {/* Future games placeholder */}
                <View style={[styles.gameCard, styles.gameCardDisabled]}>
                    <View style={[styles.gameIconContainer, { backgroundColor: theme.surfaceSecondary }]}>
                        <Text style={styles.gameIcon}>🃏</Text>
                    </View>
                    <View style={styles.gameInfo}>
                        <Text style={[styles.gameTitle, styles.textDisabled]}>More Games</Text>
                        <Text style={[styles.gameDescription, styles.textDisabled]}>Coming soon...</Text>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
    },
    backButton: {
        padding: spacing.sm,
        marginRight: spacing.md,
    },
    backButtonText: {
        fontSize: typography.sizes.xl,
        color: theme.text.primary,
    },
    title: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
    },
    container: {
        flex: 1,
    },
    content: {
        padding: spacing.lg,
    },
    subtitle: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        marginBottom: spacing.xl,
        textAlign: 'center',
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
        ...shadows.md,
    },
    gameCardDisabled: {
        opacity: 0.5,
    },
    gameIconContainer: {
        width: 64,
        height: 64,
        borderRadius: borderRadius.lg,
        backgroundColor: '#FFD700' + '15',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    gameIcon: {
        fontSize: 32,
    },
    gameInfo: {
        flex: 1,
    },
    gameTitle: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
        marginBottom: 4,
    },
    gameDescription: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
        marginBottom: spacing.xs,
    },
    playerBadge: {
        alignSelf: 'flex-start',
        backgroundColor: theme.primary + '15',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.sm,
    },
    playerBadgeText: {
        fontSize: typography.sizes.xs,
        color: theme.primary,
        fontWeight: typography.weights.semibold,
    },
    playButton: {
        backgroundColor: theme.primary,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
    },
    playButtonText: {
        color: '#fff',
        fontWeight: typography.weights.bold,
        fontSize: typography.sizes.md,
    },
    textDisabled: {
        color: theme.text.tertiary,
    },
});
