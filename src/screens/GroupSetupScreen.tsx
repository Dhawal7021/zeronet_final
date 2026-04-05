import React, { useState, useEffect, useCallback } from 'react';
import {
    ActivityIndicator,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Alert,
} from 'react-native';
import { NavigationProp, GroupSetupMode } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useWifiGroup } from '../context/WifiGroupContext';
import {
    openHotspotSettings,
    openWifiSettings,
    getDeviceIp,
    getWifiGatewayIp,
    isConnectedToWifi,
} from '../utils/WifiPermissions';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

interface Props {
    navigation: NavigationProp;
    route: {
        params: {
            mode: GroupSetupMode;
            context?: 'chat' | 'game';
        };
    };
}

export default function GroupSetupScreen({ navigation, route }: Props): React.JSX.Element {
    const { mode, context = 'chat', nextScreen } = route.params as any; // Cast to any to avoid type errors with custom param
    const isHostMode = mode === 'host';

    const { theme, isDark } = useTheme();
    const {
        isConnected,
        isSettingUp,
        hostIp,
        connectedClients,
        deviceName,
        startHosting,
        connectToHost,
        setDeviceName,
    } = useWifiGroup();

    const [localDeviceName, setLocalDeviceName] = useState(deviceName);
    const [targetHostIp, setTargetHostIp] = useState('192.168.43.1');
    const [detectedIp, setDetectedIp] = useState<string | null>(null);
    const [wifiStatus, setWifiStatus] = useState<'checking' | 'connected' | 'not-connected'>('checking');
    const [error, setError] = useState<string | null>(null);

    const styles = createStyles(theme, isDark);

    // Check network status periodically
    useEffect(() => {
        const checkNetworkStatus = async () => {
            try {
                if (isHostMode) {
                    const ip = await getDeviceIp();
                    setDetectedIp(ip);
                    // Host mode - check if IP looks like hotspot
                    if (ip === '192.168.43.1' || ip === '192.168.49.1') {
                        setWifiStatus('connected');
                    } else if (ip && ip !== '0.0.0.0') {
                        setWifiStatus('connected');
                    } else {
                        setWifiStatus('not-connected');
                    }
                } else {
                    // Client mode - check if connected to WiFi
                    const connected = await isConnectedToWifi();
                    if (connected) {
                        const gateway = await getWifiGatewayIp();
                        setDetectedIp(gateway);
                        if (gateway) {
                            setTargetHostIp(gateway);
                        }
                        setWifiStatus('connected');
                    } else {
                        setWifiStatus('not-connected');
                    }
                }
            } catch (e) {
                console.warn('Network check failed:', e);
            }
        };

        checkNetworkStatus();
        const interval = setInterval(checkNetworkStatus, 3000);
        return () => clearInterval(interval);
    }, [isHostMode]);



    // ... existing hook ...

    // Navigate when connected
    useEffect(() => {
        if (isConnected) {
            if (nextScreen) {
                // If a specific next screen was requested (e.g. game lobby), go there
                // Use replace to ensure we don't just go back to setup on back press
                (navigation as any).replace(nextScreen);
            } else if (context === 'game') {
                // Fallback for games if no nextScreen specified (legacy behavior)
                if (navigation.goBack) navigation.goBack();
            } else {
                // For chat default
                navigation.navigate('GroupChat');
            }
        }
    }, [isConnected, navigation, context, nextScreen]);

    const handleStartHosting = useCallback(async () => {
        setError(null);
        setDeviceName(localDeviceName);

        try {
            await startHosting();
        } catch (e: any) {
            setError(e.message || 'Failed to start hosting');
            Alert.alert('Error', e.message || 'Failed to start hosting');
        }
    }, [localDeviceName, setDeviceName, startHosting]);

    const handleJoinGroup = useCallback(async () => {
        if (!targetHostIp.trim()) {
            Alert.alert('Error', 'Please enter the host IP address');
            return;
        }

        setError(null);
        setDeviceName(localDeviceName);

        try {
            await connectToHost(targetHostIp.trim());
        } catch (e: any) {
            const errorMsg = e.message || 'Failed to connect to host';
            setError(errorMsg);
            Alert.alert('Connection Failed', errorMsg + '\n\nMake sure you are connected to the host\'s WiFi hotspot.');
        }
    }, [targetHostIp, localDeviceName, setDeviceName, connectToHost]);

    const handleOpenSettings = () => {
        if (isHostMode) {
            openHotspotSettings();
        } else {
            openWifiSettings();
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.navigate('GroupModeSelection')}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>
                    <View style={styles.headerCenter}>
                        <Text style={styles.headerTitle}>
                            {isHostMode ? 'Create Group' : 'Join Group'}
                        </Text>
                        <Text style={styles.headerSubtitle}>
                            {context === 'chat'
                                ? (isHostMode ? 'Set up as host' : 'Connect to host')
                                : (isHostMode ? 'Set up game lobby' : 'Connect to game host')}
                        </Text>
                    </View>
                </View>

                {/* Step 1: Name */}
                <View style={styles.stepCard}>
                    <View style={styles.stepHeader}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>1</Text>
                        </View>
                        <Text style={styles.stepTitle}>Your Name</Text>
                    </View>
                    <TextInput
                        style={styles.input}
                        value={localDeviceName}
                        onChangeText={setLocalDeviceName}
                        placeholder="Enter your display name"
                        placeholderTextColor={theme.text.tertiary}
                        maxLength={20}
                    />
                </View>

                {/* Step 2: Network Setup */}
                <View style={styles.stepCard}>
                    <View style={styles.stepHeader}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>2</Text>
                        </View>
                        <Text style={styles.stepTitle}>
                            {isHostMode ? 'Enable Hotspot' : 'Connect to Hotspot'}
                        </Text>
                    </View>

                    <Text style={styles.instructionText}>
                        {isHostMode
                            ? 'Turn on your mobile hotspot. Others will connect to it to join your group.'
                            : 'Connect to the host\'s WiFi hotspot network.'}
                    </Text>

                    <TouchableOpacity
                        style={styles.settingsButton}
                        onPress={handleOpenSettings}>
                        <Text style={styles.settingsButtonIcon}>
                            {isHostMode ? '📡' : '📶'}
                        </Text>
                        <Text style={styles.settingsButtonText}>
                            {isHostMode ? 'Open Hotspot Settings' : 'Open WiFi Settings'}
                        </Text>
                    </TouchableOpacity>

                    {/* Status Indicator */}
                    <View style={[
                        styles.statusCard,
                        wifiStatus === 'connected' && styles.statusCardConnected,
                        wifiStatus === 'not-connected' && styles.statusCardDisconnected,
                    ]}>
                        {wifiStatus === 'checking' ? (
                            <ActivityIndicator color={theme.primary} size="small" />
                        ) : (
                            <Text style={styles.statusIcon}>
                                {wifiStatus === 'connected' ? '✓' : '○'}
                            </Text>
                        )}
                        <View style={styles.statusContent}>
                            <Text style={[
                                styles.statusText,
                                wifiStatus === 'connected' && styles.statusTextConnected,
                            ]}>
                                {wifiStatus === 'checking' && 'Checking network...'}
                                {wifiStatus === 'connected' && (isHostMode ? 'Ready to host' : 'WiFi connected')}
                                {wifiStatus === 'not-connected' && (isHostMode ? 'Enable hotspot to continue' : 'Not connected to WiFi')}
                            </Text>
                            {detectedIp && wifiStatus === 'connected' && (
                                <Text style={styles.ipText}>
                                    {isHostMode ? `Your IP: ${detectedIp}` : `Host IP: ${detectedIp}`}
                                </Text>
                            )}
                        </View>
                    </View>
                </View>

                {/* Step 3 (Client only): Enter Host IP */}
                {!isHostMode && (
                    <View style={styles.stepCard}>
                        <View style={styles.stepHeader}>
                            <View style={styles.stepNumber}>
                                <Text style={styles.stepNumberText}>3</Text>
                            </View>
                            <Text style={styles.stepTitle}>Host IP Address</Text>
                        </View>
                        <Text style={styles.instructionText}>
                            Usually detected automatically. Only change if connection fails.
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={targetHostIp}
                            onChangeText={setTargetHostIp}
                            placeholder="192.168.43.1"
                            placeholderTextColor={theme.text.tertiary}
                            keyboardType="numeric"
                        />
                    </View>
                )}

                {/* Connected Clients (Host only) */}
                {isHostMode && connectedClients.length > 0 && (
                    <View style={styles.stepCard}>
                        <View style={styles.stepHeader}>
                            <View style={[styles.stepNumber, styles.clientsNumber]}>
                                <Text style={styles.stepNumberText}>
                                    {connectedClients.length}
                                </Text>
                            </View>
                            <Text style={styles.stepTitle}>Connected Members</Text>
                        </View>
                        {connectedClients.map((client) => (
                            <View key={client.id} style={styles.clientItem}>
                                <View style={styles.clientAvatar}>
                                    <Text style={styles.clientAvatarText}>
                                        {client.name.charAt(0).toUpperCase()}
                                    </Text>
                                </View>
                                <Text style={styles.clientName}>{client.name}</Text>
                                <Text style={styles.clientIp}>{client.ip}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {/* Error Message */}
                {error && (
                    <View style={styles.errorCard}>
                        <Text style={styles.errorText}>⚠️ {error}</Text>
                    </View>
                )}

                {/* Action Button */}
                <TouchableOpacity
                    style={[
                        styles.actionButton,
                        isSettingUp && styles.actionButtonDisabled,
                    ]}
                    onPress={isHostMode ? handleStartHosting : handleJoinGroup}
                    disabled={isSettingUp}>
                    {isSettingUp ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                        <Text style={styles.actionButtonText}>
                            {isHostMode
                                ? (context === 'chat' ? 'Start Group Chat' : 'Start Game')
                                : (context === 'chat' ? 'Join Group' : 'Join Game')}
                        </Text>
                    )}
                </TouchableOpacity>
            </ScrollView>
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
    },
    content: {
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
    stepCard: {
        backgroundColor: theme.surface,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: theme.border,
    },
    stepHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    stepNumber: {
        width: 28,
        height: 28,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.sm,
    },
    clientsNumber: {
        backgroundColor: theme.online,
    },
    stepNumberText: {
        fontSize: typography.sizes.sm,
        fontWeight: typography.weights.bold,
        color: '#FFFFFF',
    },
    stepTitle: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
    },
    instructionText: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
        marginBottom: spacing.md,
        lineHeight: 20,
    },
    input: {
        backgroundColor: theme.background,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        fontSize: typography.sizes.md,
        color: theme.text.primary,
        borderWidth: 1,
        borderColor: theme.border,
    },
    settingsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.surfaceSecondary,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    settingsButtonIcon: {
        fontSize: 20,
    },
    settingsButtonText: {
        fontSize: typography.sizes.md,
        fontWeight: typography.weights.medium,
        color: theme.text.primary,
    },
    statusCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surfaceSecondary,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        gap: spacing.md,
    },
    statusCardConnected: {
        backgroundColor: theme.online + '15',
    },
    statusCardDisconnected: {
        backgroundColor: theme.warning + '15',
    },
    statusIcon: {
        fontSize: 20,
        fontWeight: typography.weights.bold,
        color: theme.text.secondary,
    },
    statusContent: {
        flex: 1,
    },
    statusText: {
        fontSize: typography.sizes.sm,
        color: theme.text.secondary,
    },
    statusTextConnected: {
        color: theme.online,
        fontWeight: typography.weights.medium,
    },
    ipText: {
        fontSize: typography.sizes.xs,
        color: theme.text.tertiary,
        marginTop: 2,
    },
    clientItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        gap: spacing.sm,
    },
    clientAvatar: {
        width: 36,
        height: 36,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    clientAvatarText: {
        fontSize: typography.sizes.md,
        fontWeight: typography.weights.semibold,
        color: theme.primary,
    },
    clientName: {
        flex: 1,
        fontSize: typography.sizes.md,
        color: theme.text.primary,
    },
    clientIp: {
        fontSize: typography.sizes.xs,
        color: theme.text.tertiary,
    },
    errorCard: {
        backgroundColor: theme.error + '15',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: theme.error + '30',
    },
    errorText: {
        fontSize: typography.sizes.sm,
        color: theme.error,
    },
    actionButton: {
        backgroundColor: theme.primary,
        borderRadius: borderRadius.full,
        padding: spacing.md,
        alignItems: 'center',
        marginTop: spacing.md,
        ...shadows.md,
    },
    actionButtonDisabled: {
        backgroundColor: theme.surfaceSecondary,
    },
    actionButtonText: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.semibold,
        color: '#FFFFFF',
    },
});
