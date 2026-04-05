import React from 'react';
import {
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { NavigationProp } from '../types';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

export default function GroupModeSelectionScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { theme, isDark } = useTheme();
    const styles = createStyles(theme, isDark);

    const { context = 'chat', nextScreen } = ((navigation as any).getState().routes.find((r: any) => r.name === 'GroupModeSelection')?.params || {}) as any;

    const handleCreateGroup = () => {
        navigation.navigate('GroupSetup', { mode: 'host', context, nextScreen });
    };

    const handleJoinGroup = () => {
        navigation.navigate('GroupSetup', { mode: 'client', context, nextScreen });
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.navigate('Home')}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>
                    <View style={styles.headerCenter}>
                        <Text style={styles.headerTitle}>
                            {context === 'game' ? 'Dots & Boxes' : 'Group Chat'}
                        </Text>
                        <Text style={styles.headerSubtitle}>
                            {context === 'game'
                                ? 'Set up multiplayer game offline'
                                : 'Chat with multiple devices offline'}
                        </Text>
                    </View>
                </View>

                {/* Info Card */}
                <View style={styles.infoCard}>
                    <View style={styles.infoIcon}>
                        <Text style={styles.infoIconText}>📶</Text>
                    </View>
                    <Text style={styles.infoTitle}>How it works</Text>
                    <Text style={styles.infoText}>
                        One device creates a WiFi hotspot and hosts the {context === 'game' ? 'game' : 'group'}.{'\n'}
                        Other devices connect to that hotspot to join.{'\n'}
                        No internet required — works completely offline!
                    </Text>
                </View>

                {/* Mode Selection Cards */}
                <View style={styles.cardsContainer}>
                    {/* Create Group Card */}
                    <TouchableOpacity
                        style={styles.modeCard}
                        onPress={handleCreateGroup}
                        activeOpacity={0.8}>
                        <View style={[styles.modeIcon, styles.hostIcon]}>
                            <Text style={styles.modeIconText}>📡</Text>
                        </View>
                        <Text style={styles.modeTitle}>
                            {context === 'game' ? 'Host Game' : 'Create Group'}
                        </Text>
                        <Text style={styles.modeSubtitle}>
                            Turn on your hotspot and invite others to join your {context === 'game' ? 'game' : 'group'}
                        </Text>
                        <View style={styles.modeBadge}>
                            <Text style={styles.modeBadgeText}>HOST</Text>
                        </View>
                    </TouchableOpacity>

                    {/* Join Group Card */}
                    <TouchableOpacity
                        style={styles.modeCard}
                        onPress={handleJoinGroup}
                        activeOpacity={0.8}>
                        <View style={[styles.modeIcon, styles.clientIcon]}>
                            <Text style={styles.modeIconText}>📱</Text>
                        </View>
                        <Text style={styles.modeTitle}>
                            {context === 'game' ? 'Join Game' : 'Join Group'}
                        </Text>
                        <Text style={styles.modeSubtitle}>
                            Connect to a host's WiFi hotspot to join their {context === 'game' ? 'game' : 'group chat'}
                        </Text>
                        <View style={[styles.modeBadge, styles.clientBadge]}>
                            <Text style={styles.modeBadgeText}>JOIN</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: theme.background,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xxl,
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
        marginRight: spacing.sm,
        ...shadows.sm,
    },
    backButtonText: {
        fontSize: 20,
        color: theme.text.primary,
        fontWeight: typography.weights.medium,
    },
    headerCenter: {
        flex: 1,
    },
    headerTitle: {
        fontSize: typography.sizes.xl,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
    },
    headerSubtitle: {
        fontSize: typography.sizes.xs,
        color: theme.text.secondary,
        marginTop: 2,
    },
    infoCard: {
        backgroundColor: theme.primary + '10',
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginBottom: spacing.xl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.primary + '20',
    },
    infoIcon: {
        width: 56,
        height: 56,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    infoIconText: {
        fontSize: 28,
    },
    infoTitle: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
        marginBottom: spacing.sm,
    },
    infoText: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
        textAlign: 'center',
        lineHeight: 20,
    },
    cardsContainer: {
        gap: spacing.md,
    },
    modeCard: {
        backgroundColor: theme.surface,
        borderRadius: borderRadius.xl,
        padding: spacing.xl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.border,
        ...shadows.md,
    },
    modeIcon: {
        width: 72,
        height: 72,
        borderRadius: borderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    hostIcon: {
        backgroundColor: theme.primary + '15',
    },
    clientIcon: {
        backgroundColor: theme.secondary + '15',
    },
    modeIconText: {
        fontSize: 36,
    },
    modeTitle: {
        fontSize: typography.sizes.xl,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
        marginBottom: spacing.xs,
    },
    modeSubtitle: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
        textAlign: 'center',
        marginBottom: spacing.md,
        lineHeight: 20,
    },
    modeBadge: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
    },
    clientBadge: {
        backgroundColor: theme.secondary,
    },
    modeBadgeText: {
        fontSize: typography.sizes.xs,
        fontWeight: typography.weights.bold,
        color: '#FFFFFF',
        letterSpacing: 1,
    },
});
