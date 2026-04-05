import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { NavigationProp } from '../types';
import { useBluetooth } from '../context/BluetoothContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

export default function ConnectionScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const {
        devices,
        isScanning,
        isHosting,
        connectedDevice,
        scanDevices,
        startHosting,
        stopHosting,
        connectToDevice,
        disconnect,
    } = useBluetooth();
    const { theme, isDark } = useTheme();
    const [errorModal, setErrorModal] = useState<{ visible: boolean; message: string }>({
        visible: false,
        message: '',
    });

    // Map raw errors to user-friendly messages
    const getUserFriendlyError = (error: string): string => {
        if (error.includes('read failed') || error.includes('IOException')) {
            return 'Could not connect to this device. Please make sure the ZeroNet app is open on the other device and it is set to "visible".';
        }
        if (error.includes('timeout') || error.includes('closed')) {
            return 'Connection timed out. Try moving the devices closer together and try again.';
        }
        if (error.includes('Already connected')) {
            return 'You are already connected to a device. Disconnect first to connect to another device.';
        }
        if (error.includes('Already hosting')) {
            return 'You are currently hosting. Turn off visibility first to connect to another device.';
        }
        return 'Could not connect to this device. Please ensure the other device has ZeroNet open and is discoverable.';
    };

    const handleScan = useCallback(() => {
        scanDevices();
    }, [scanDevices]);

    const handleHostingToggle = useCallback(() => {
        if (isHosting) {
            stopHosting();
        } else {
            startHosting();
        }
    }, [isHosting, startHosting, stopHosting]);

    const handleConnect = useCallback(async (device: any) => {
        try {
            await connectToDevice(device);
        } catch (e: any) {
            const friendlyMessage = getUserFriendlyError(e.message || '');
            setErrorModal({ visible: true, message: friendlyMessage });
        }
    }, [connectToDevice]);

    const handleDisconnect = useCallback(async () => {
        await disconnect();
    }, [disconnect]);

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
                    <View style={styles.headerCenter}>
                        <Text style={styles.headerTitle}>Scan & Connect</Text>
                        <Text style={styles.headerSubtitle}>
                            {connectedDevice
                                ? `Connected to ${connectedDevice.name || connectedDevice.address}`
                                : 'Find devices to start chatting'}
                        </Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.scanButton, isScanning && styles.scanButtonActive]}
                        onPress={handleScan}
                        disabled={isScanning}>
                        {isScanning ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <Text style={styles.scanButtonText}>Scan</Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Visibility Card */}
                <TouchableOpacity
                    style={styles.visibilityCard}
                    onPress={handleHostingToggle}
                    activeOpacity={0.7}>
                    <View style={[styles.visibilityIcon, isHosting && styles.visibilityIconActive]}>
                        <Text style={styles.visibilityIconText}>{isHosting ? '📡' : '👁️'}</Text>
                    </View>
                    <View style={styles.visibilityContent}>
                        <Text style={styles.visibilityTitle}>
                            {isHosting ? 'Visible & Waiting' : 'Make device visible'}
                        </Text>
                        <Text style={styles.visibilitySubtitle}>
                            {isHosting
                                ? 'Others can now find and connect to you'
                                : 'Tap to make device discoverable to scans'}
                        </Text>
                    </View>
                    <View style={[styles.toggleSwitch, isHosting && styles.toggleSwitchOn]}>
                        <View style={[styles.toggleKnob, isHosting && styles.toggleKnobOn]} />
                    </View>
                </TouchableOpacity>

                {/* Device List */}
                <View style={styles.listContainer}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>
                            {devices.length > 0 ? 'Available Devices' : 'Discovered Devices'}
                        </Text>
                        {isScanning && (
                            <View style={styles.scanningBadge}>
                                <ActivityIndicator color={theme.primary} size="small" />
                                <Text style={styles.scanningText}>Scanning...</Text>
                            </View>
                        )}
                    </View>

                    <FlatList
                        data={devices}
                        keyExtractor={item => item.address || item.id || Math.random().toString()}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={
                            !isScanning ? (
                                <View style={styles.emptyContainer}>
                                    <View style={styles.emptyIcon}>
                                        <Text style={styles.emptyIconText}>📱</Text>
                                    </View>
                                    <Text style={styles.emptyTitle}>No devices found</Text>
                                    <Text style={styles.emptyText}>
                                        Tap "Scan" to discover nearby devices
                                    </Text>
                                </View>
                            ) : null
                        }
                        renderItem={({ item }) => {
                            const isConnectedToItem = connectedDevice &&
                                (connectedDevice.address === item.address || connectedDevice.id === item.id);

                            return (
                                <TouchableOpacity
                                    style={[
                                        styles.deviceCard,
                                        (isHosting || (connectedDevice && !isConnectedToItem)) && styles.deviceCardDisabled,
                                        isConnectedToItem && styles.deviceCardConnected
                                    ]}
                                    onPress={() => handleConnect(item)}
                                    disabled={isHosting || (!!connectedDevice && !isConnectedToItem)}
                                    activeOpacity={0.7}>
                                    <View style={[
                                        styles.deviceAvatar,
                                        isConnectedToItem && styles.deviceAvatarConnected
                                    ]}>
                                        <Text style={styles.deviceAvatarText}>
                                            {(item.name || 'D').charAt(0).toUpperCase()}
                                        </Text>
                                    </View>
                                    <View style={styles.deviceInfo}>
                                        <Text style={styles.deviceName}>
                                            {item.name || item.address || 'Unknown Device'}
                                        </Text>
                                        <Text style={styles.deviceAddress}>
                                            {item.address || item.id}
                                        </Text>
                                    </View>
                                    <View style={[
                                        styles.connectButton,
                                        isConnectedToItem && styles.connectButtonActive
                                    ]}>
                                        <Text style={[
                                            styles.connectButtonText,
                                            isConnectedToItem && styles.connectButtonTextActive
                                        ]}>
                                            {isConnectedToItem ? '✓ Connected' : 'Connect'}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        }}
                    />
                </View>

                {/* Disconnect Button - shown when connected */}
                {connectedDevice && (
                    <TouchableOpacity
                        style={styles.disconnectCard}
                        onPress={handleDisconnect}
                        activeOpacity={0.7}>
                        <View style={styles.disconnectIcon}>
                            <Text style={styles.disconnectIconText}>⏻</Text>
                        </View>
                        <View style={styles.disconnectContent}>
                            <Text style={styles.disconnectTitle}>Disconnect</Text>
                            <Text style={styles.disconnectSubtitle}>
                                End connection with {connectedDevice.name || 'device'}
                            </Text>
                        </View>
                    </TouchableOpacity>
                )}
            </View>

            {/* Error Modal */}
            <Modal visible={errorModal.visible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalIcon}>
                            <Text style={styles.modalIconText}>⚠️</Text>
                        </View>
                        <Text style={styles.modalTitle}>Connection Failed</Text>
                        <Text style={styles.modalMessage}>{errorModal.message}</Text>
                        <TouchableOpacity
                            style={styles.modalButton}
                            onPress={() => setErrorModal({ visible: false, message: '' })}>
                            <Text style={styles.modalButtonText}>OK</Text>
                        </TouchableOpacity>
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
        flex: 1,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
    },
    header: {
        flexDirection: 'row',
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
    scanButton: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
        minWidth: 70,
        alignItems: 'center',
    },
    scanButtonActive: {
        backgroundColor: theme.primaryDark,
    },
    scanButtonText: {
        color: '#FFFFFF',
        fontSize: typography.sizes.sm,
        fontWeight: typography.weights.semibold,
    },
    visibilityCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surface,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: theme.border,
        ...shadows.sm,
    },
    visibilityIcon: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.md,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    visibilityIconActive: {
        backgroundColor: theme.primary + '20',
    },
    visibilityIconText: {
        fontSize: 22,
    },
    visibilityContent: {
        flex: 1,
    },
    visibilityTitle: {
        fontSize: typography.sizes.md,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
        marginBottom: 2,
    },
    visibilitySubtitle: {
        fontSize: typography.sizes.xs,
        color: theme.text.secondary,
    },
    toggleSwitch: {
        width: 50,
        height: 28,
        borderRadius: 14,
        backgroundColor: theme.surfaceSecondary,
        padding: 2,
        justifyContent: 'center',
    },
    toggleSwitchOn: {
        backgroundColor: theme.primary,
    },
    toggleKnob: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
        ...shadows.sm,
    },
    toggleKnobOn: {
        alignSelf: 'flex-end',
    },
    listContainer: {
        flex: 1,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    sectionTitle: {
        fontSize: typography.sizes.sm,
        fontWeight: typography.weights.semibold,
        color: theme.text.secondary,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    scanningBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    scanningText: {
        fontSize: typography.sizes.xs,
        color: theme.primary,
        fontWeight: typography.weights.medium,
    },
    listContent: {
        paddingBottom: spacing.lg,
    },
    deviceCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surface,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.sm,
        borderWidth: 1,
        borderColor: theme.border,
    },
    deviceCardDisabled: {
        opacity: 0.5,
    },
    deviceCardConnected: {
        borderColor: theme.online,
        backgroundColor: theme.online + '08',
    },
    deviceAvatar: {
        width: 44,
        height: 44,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    deviceAvatarConnected: {
        backgroundColor: theme.online + '20',
    },
    deviceAvatarText: {
        fontSize: 18,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
    },
    deviceInfo: {
        flex: 1,
    },
    deviceName: {
        fontSize: typography.sizes.md,
        fontWeight: typography.weights.medium,
        color: theme.text.primary,
    },
    deviceAddress: {
        fontSize: typography.sizes.xs,
        color: theme.text.tertiary,
        marginTop: 2,
    },
    connectButton: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 2,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
    },
    connectButtonActive: {
        backgroundColor: theme.online,
    },
    connectButtonText: {
        fontSize: typography.sizes.xs,
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
    },
    connectButtonTextActive: {
        color: '#FFFFFF',
    },
    emptyContainer: {
        alignItems: 'center',
        paddingTop: spacing.xxl,
    },
    emptyIcon: {
        width: 72,
        height: 72,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    emptyIconText: {
        fontSize: 32,
    },
    emptyTitle: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
        marginBottom: spacing.xs,
    },
    emptyText: {
        color: theme.text.tertiary,
        textAlign: 'center',
    },
    disconnectCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.error + '15',
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginTop: spacing.lg,
        borderWidth: 1,
        borderColor: theme.error + '30',
    },
    disconnectIcon: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.md,
        backgroundColor: theme.error + '20',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    disconnectIconText: {
        fontSize: 22,
        color: theme.error,
    },
    disconnectContent: {
        flex: 1,
    },
    disconnectTitle: {
        fontSize: typography.sizes.md,
        fontWeight: typography.weights.semibold,
        color: theme.error,
        marginBottom: 2,
    },
    disconnectSubtitle: {
        fontSize: typography.sizes.xs,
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
        backgroundColor: theme.warning + '20',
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
    modalButton: {
        backgroundColor: theme.primary,
        paddingHorizontal: spacing.xxl,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
    },
    modalButtonText: {
        color: '#FFFFFF',
        fontWeight: typography.weights.semibold,
        fontSize: typography.sizes.md,
    },
});
