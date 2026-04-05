import React, { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { NavigationProp } from '../types';
import { useBluetooth } from '../context/BluetoothContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

export default function HomeScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { isConnected } = useBluetooth();
    const { theme, isDark, toggleTheme } = useTheme();
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const translateAnim = useRef(new Animated.Value(20)).current;
    const [showNotConnected, setShowNotConnected] = useState<null | 'Chat' | 'Games'>(null);

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(translateAnim, {
                toValue: 0,
                duration: 500,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();
    }, [fadeAnim, translateAnim]);

    const handleScanAndConnect = () => {
        navigation.navigate('Connection');
    };

    const handleOpenChat = () => {
        if (!isConnected) {
            setShowNotConnected('Chat');
            return;
        }
        navigation.navigate('Chat');
    };

    const handleOpenGames = () => {
        if (!isConnected) {
            setShowNotConnected('Games');
            return;
        }
        navigation.navigate('Games');
    };

    const styles = createStyles(theme, isDark);

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <Animated.View
                    style={[
                        styles.container,
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: translateAnim }],
                        },
                    ]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.greeting}>Hello,</Text>
                            <Text style={styles.appName}>ZeroNet</Text>
                            <Text style={styles.subtitle}>Offline Bluetooth Mesh</Text>
                        </View>
                        <View style={styles.headerRight}>
                            <TouchableOpacity
                                style={styles.themeToggle}
                                onPress={toggleTheme}
                            >
                                <Text style={styles.themeToggleIcon}>
                                    {isDark ? '☀️' : '🌙'}
                                </Text>
                            </TouchableOpacity>
                            <View
                                style={[
                                    styles.statusPill,
                                    isConnected ? styles.statusConnected : styles.statusDisconnected,
                                ]}>
                                <View style={[
                                    styles.statusDot,
                                    { backgroundColor: isConnected ? theme.online : theme.offline }
                                ]} />
                                <Text style={styles.statusText}>
                                    {isConnected ? '1 device' : 'No devices'}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Primary Action Card */}
                    <TouchableOpacity
                        style={styles.primaryCard}
                        onPress={handleScanAndConnect}
                        activeOpacity={0.8}>
                        <View style={styles.primaryCardIcon}>
                            <Text style={styles.primaryCardIconText}>📡</Text>
                        </View>
                        <View style={styles.primaryCardContent}>
                            <Text style={styles.primaryCardTitle}>Scan & Connect</Text>
                            <Text style={styles.primaryCardSubtitle}>
                                Discover nearby devices and start a peer-to-peer session
                            </Text>
                        </View>
                        <View style={styles.primaryCardArrow}>
                            <Text style={styles.arrowText}>→</Text>
                        </View>
                    </TouchableOpacity>

                    {/* Feature Cards */}
                    <View style={styles.featuresSection}>
                        <Text style={styles.sectionTitle}>Quick Actions</Text>

                        <TouchableOpacity
                            style={styles.featureCard}
                            onPress={handleOpenChat}
                            activeOpacity={0.7}>
                            <View style={[styles.featureIcon, { backgroundColor: theme.primary + '15' }]}>
                                <Text style={styles.featureIconText}>💬</Text>
                            </View>
                            <View style={styles.featureContent}>
                                <Text style={styles.featureTitle}>Chats</Text>
                                <Text style={styles.featureSubtitle}>
                                    Message your connected device instantly
                                </Text>
                            </View>
                            <Text style={styles.featureArrow}>›</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.featureCard}
                            onPress={handleOpenGames}
                            activeOpacity={0.7}>
                            <View style={[styles.featureIcon, { backgroundColor: theme.secondary + '15' }]}>
                                <Text style={styles.featureIconText}>🎮</Text>
                            </View>
                            <View style={styles.featureContent}>
                                <Text style={styles.featureTitle}>Games</Text>
                                <Text style={styles.featureSubtitle}>
                                    Play offline games with your nearby friend
                                </Text>
                            </View>
                            <Text style={styles.featureArrow}>›</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.featureCard}
                            onPress={() => navigation.navigate('GroupModeSelection')}
                            activeOpacity={0.7}>
                            <View style={[styles.featureIcon, { backgroundColor: theme.accent + '15' }]}>
                                <Text style={styles.featureIconText}>👥</Text>
                            </View>
                            <View style={styles.featureContent}>
                                <Text style={styles.featureTitle}>Group Chat</Text>
                                <Text style={styles.featureSubtitle}>
                                    Chat with multiple devices via WiFi hotspot
                                </Text>
                            </View>
                            <Text style={styles.featureArrow}>›</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.featureCard}
                            onPress={() => navigation.navigate('MultiplayerGames')}
                            activeOpacity={0.7}>
                            <View style={[styles.featureIcon, { backgroundColor: '#FFD700' + '15' }]}>
                                <Text style={styles.featureIconText}>🎲</Text>
                            </View>
                            <View style={styles.featureContent}>
                                <Text style={styles.featureTitle}>Multiplayer Games</Text>
                                <Text style={styles.featureSubtitle}>
                                    Play games with up to 4 players via WiFi
                                </Text>
                            </View>
                            <Text style={styles.featureArrow}>›</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Not Connected Dialog */}
                    {showNotConnected && (
                        <View style={styles.dialogOverlay}>
                            <View style={styles.dialogCard}>
                                <View style={styles.dialogIcon}>
                                    <Text style={styles.dialogIconText}>📵</Text>
                                </View>
                                <Text style={styles.dialogTitle}>Not Connected</Text>
                                <Text style={styles.dialogMessage}>
                                    Connect to a device before starting a{' '}
                                    {showNotConnected === 'Chat' ? 'chat' : 'game'}.
                                </Text>
                                <View style={styles.dialogActions}>
                                    <TouchableOpacity
                                        onPress={() => setShowNotConnected(null)}
                                        style={styles.dialogSecondaryButton}>
                                        <Text style={styles.dialogSecondaryText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={() => {
                                            setShowNotConnected(null);
                                            navigation.navigate('Connection');
                                        }}
                                        style={styles.dialogPrimaryButton}>
                                        <Text style={styles.dialogPrimaryText}>Connect</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    )}
                </Animated.View>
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
        paddingBottom: spacing.xxl,
    },
    container: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing.xl,
        marginTop: spacing.sm,
    },
    greeting: {
        fontSize: typography.sizes.lg,
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
    },
    appName: {
        fontSize: typography.sizes.display,
        fontWeight: typography.weights.bold,
        color: theme.primary,
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: typography.sizes.sm,
        color: theme.text.tertiary,
        marginTop: 2,
    },
    headerRight: {
        alignItems: 'flex-end',
        gap: spacing.sm,
    },
    themeToggle: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surface,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.sm,
    },
    themeToggleIcon: {
        fontSize: 18,
    },
    statusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 2,
        borderRadius: borderRadius.full,
        gap: spacing.xs,
    },
    statusConnected: {
        backgroundColor: theme.online + '20',
    },
    statusDisconnected: {
        backgroundColor: theme.surfaceSecondary,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    statusText: {
        fontSize: typography.sizes.xs,
        fontWeight: typography.weights.medium,
        color: theme.text.secondary,
    },
    primaryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.primary,
        padding: spacing.lg,
        borderRadius: borderRadius.xl,
        marginBottom: spacing.xl,
        ...shadows.lg,
    },
    primaryCardIcon: {
        width: 52,
        height: 52,
        borderRadius: borderRadius.lg,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    primaryCardIconText: {
        fontSize: 24,
    },
    primaryCardContent: {
        flex: 1,
    },
    primaryCardTitle: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.bold,
        color: '#FFFFFF',
        marginBottom: 4,
    },
    primaryCardSubtitle: {
        fontSize: typography.sizes.sm,
        color: 'rgba(255, 255, 255, 0.8)',
        lineHeight: 18,
    },
    primaryCardArrow: {
        width: 36,
        height: 36,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    arrowText: {
        fontSize: 18,
        color: '#FFFFFF',
        fontWeight: typography.weights.bold,
    },
    featuresSection: {
        gap: spacing.md,
    },
    sectionTitle: {
        fontSize: typography.sizes.sm,
        fontWeight: typography.weights.semibold,
        color: theme.text.secondary,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: spacing.xs,
    },
    featureCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surface,
        padding: spacing.lg,
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: theme.border,
        ...shadows.sm,
    },
    featureIcon: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    featureIconText: {
        fontSize: 22,
    },
    featureContent: {
        flex: 1,
    },
    featureTitle: {
        fontSize: typography.sizes.md,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
        marginBottom: 2,
    },
    featureSubtitle: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
        lineHeight: 18,
    },
    featureArrow: {
        fontSize: 24,
        color: theme.text.tertiary,
        fontWeight: '300',
    },
    dialogOverlay: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        backgroundColor: theme.overlay,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        zIndex: 1000,
    },
    dialogCard: {
        width: '100%',
        borderRadius: borderRadius.xxl,
        backgroundColor: theme.surface,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xl,
        alignItems: 'center',
        ...shadows.xl,
    },
    dialogIcon: {
        width: 64,
        height: 64,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    dialogIconText: {
        fontSize: 28,
    },
    dialogTitle: {
        fontSize: typography.sizes.xl,
        fontWeight: typography.weights.bold,
        color: theme.text.primary,
        marginBottom: spacing.sm,
    },
    dialogMessage: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        marginBottom: spacing.xl,
        textAlign: 'center',
        lineHeight: 22,
    },
    dialogActions: {
        flexDirection: 'row',
        gap: spacing.md,
        width: '100%',
    },
    dialogPrimaryButton: {
        flex: 1,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
        alignItems: 'center',
    },
    dialogPrimaryText: {
        color: '#FFFFFF',
        fontWeight: typography.weights.semibold,
        fontSize: typography.sizes.md,
    },
    dialogSecondaryButton: {
        flex: 1,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        alignItems: 'center',
    },
    dialogSecondaryText: {
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
        fontSize: typography.sizes.md,
    },
});
