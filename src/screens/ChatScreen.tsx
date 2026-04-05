import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Animated,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { NavigationProp } from '../types';
import { useBluetooth } from '../context/BluetoothContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

export default function ChatScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { isConnected, messages, sendMessage, connectedDevice, disconnect } = useBluetooth();
    const { theme, isDark } = useTheme();
    const [inputText, setInputText] = useState('');
    const flatListRef = useRef<FlatList>(null);

    const handleSend = useCallback(async () => {
        if (!inputText.trim()) return;

        try {
            await sendMessage(inputText.trim());
            setInputText('');
        } catch (e) {
            // Error handled in context
        }
    }, [inputText, sendMessage]);

    const handleDisconnect = () => {
        disconnect();
        navigation.navigate('Home');
    };

    const formatTime = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const styles = createStyles(theme, isDark);

    const deviceName = connectedDevice
        ? (connectedDevice.name || connectedDevice.address?.substring(0, 8) || 'Device')
        : 'Chat';

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>

                {/* Gradient Header */}
                <LinearGradient
                    colors={theme.gradients.header as [string, string]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.navigate('Home')}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>

                    <View style={styles.headerCenter}>
                        <View style={styles.avatarContainer}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>
                                    {deviceName.charAt(0).toUpperCase()}
                                </Text>
                            </View>
                            <View style={[
                                styles.onlineIndicator,
                                { backgroundColor: isConnected ? '#22C55E' : '#94A3B8' }
                            ]} />
                        </View>
                        <View style={styles.headerInfo}>
                            <Text style={styles.headerTitle} numberOfLines={1}>
                                {deviceName}
                            </Text>
                            <Text style={styles.headerStatus}>
                                {isConnected ? 'Online' : 'Offline'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.headerActions}>
                        <TouchableOpacity
                            style={[styles.headerButton, styles.disconnectButton]}
                            onPress={handleDisconnect}>
                            <Text style={styles.disconnectButtonText}>⏻</Text>
                        </TouchableOpacity>
                    </View>
                </LinearGradient>

                {/* Messages */}
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={item => item.id}
                    style={styles.messagesList}
                    contentContainerStyle={styles.messagesContent}
                    inverted={false}
                    onContentSizeChange={() => {
                        flatListRef.current?.scrollToEnd({ animated: true });
                    }}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <View style={styles.emptyIcon}>
                                <Text style={styles.emptyIconText}>💬</Text>
                            </View>
                            <Text style={styles.emptyTitle}>
                                {isConnected ? 'Start chatting!' : 'Not connected'}
                            </Text>
                            <Text style={styles.emptyText}>
                                {isConnected
                                    ? 'Send a message to begin the conversation'
                                    : 'Connect to a device to start chatting'}
                            </Text>
                        </View>
                    }
                    renderItem={({ item, index }) => {
                        return (
                            <Animated.View
                                style={[
                                    styles.messageBubble,
                                    item.isSent ? styles.messageSent : styles.messageReceived,
                                ]}>
                                <Text style={[
                                    styles.messageText,
                                    item.isSent ? styles.textSent : styles.textReceived
                                ]}>
                                    {item.text}
                                </Text>
                                <Text style={[
                                    styles.messageTime,
                                    item.isSent ? styles.timeSent : styles.timeReceived
                                ]}>
                                    {formatTime(item.timestamp)}
                                </Text>
                            </Animated.View>
                        );
                    }}
                />

                {/* Input Area */}
                <View style={styles.inputContainer}>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            value={inputText}
                            onChangeText={setInputText}
                            placeholder="Type a message..."
                            placeholderTextColor={theme.text.tertiary}
                            multiline
                            maxLength={500}
                            editable={isConnected}
                        />
                    </View>
                    <TouchableOpacity
                        style={[
                            styles.sendButton,
                            (!inputText.trim() || !isConnected) && styles.sendButtonDisabled,
                        ]}
                        onPress={handleSend}
                        disabled={!inputText.trim() || !isConnected}>
                        <Text style={styles.sendButtonText}>➤</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        paddingTop: spacing.md,
    },
    backButton: {
        width: 36,
        height: 36,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButtonText: {
        fontSize: 18,
        color: '#FFFFFF',
        fontWeight: typography.weights.medium,
    },
    headerCenter: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: spacing.md,
    },
    avatarContainer: {
        position: 'relative',
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 16,
        fontWeight: typography.weights.semibold,
        color: '#FFFFFF',
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 12,
        height: 12,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    headerInfo: {
        marginLeft: spacing.md,
        flex: 1,
    },
    headerTitle: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.semibold,
        color: '#FFFFFF',
    },
    headerStatus: {
        fontSize: typography.sizes.xs,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 2,
    },
    headerActions: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    headerButton: {
        width: 36,
        height: 36,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerButtonText: {
        fontSize: 16,
    },
    disconnectButton: {
        backgroundColor: 'rgba(239, 68, 68, 0.25)',
    },
    disconnectButtonText: {
        fontSize: 16,
        color: '#FFFFFF',
        fontWeight: typography.weights.semibold,
    },
    messagesList: {
        flex: 1,
        backgroundColor: theme.background,
    },
    messagesContent: {
        padding: spacing.md,
        flexGrow: 1,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.xxl * 2,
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
        fontSize: typography.sizes.sm,
        color: theme.text.tertiary,
        textAlign: 'center',
    },
    messageBubble: {
        maxWidth: '75%',
        marginVertical: spacing.xs + 2,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm + 4,
        borderRadius: borderRadius.bubble,
    },
    messageSent: {
        alignSelf: 'flex-end',
        backgroundColor: theme.messageSent,
        borderTopRightRadius: borderRadius.xs + 2,
        ...shadows.sm,
    },
    messageReceived: {
        alignSelf: 'flex-start',
        backgroundColor: theme.messageReceived,
        borderTopLeftRadius: borderRadius.xs + 2,
        borderWidth: isDark ? 0 : 1,
        borderColor: theme.border,
    },
    messageText: {
        fontSize: typography.sizes.md,
        lineHeight: 21,
        fontWeight: typography.weights.regular,
    },
    textSent: {
        color: '#FFFFFF',
    },
    textReceived: {
        color: theme.text.primary,
    },
    messageTime: {
        fontSize: 9,
        marginTop: 3,
        alignSelf: 'flex-end',
        opacity: 0.7,
    },
    timeSent: {
        color: 'rgba(255, 255, 255, 0.7)',
    },
    timeReceived: {
        color: theme.text.tertiary,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        backgroundColor: 'transparent',
        gap: spacing.sm,
    },
    inputWrapper: {
        flex: 1,
        backgroundColor: theme.surface,
        borderRadius: borderRadius.xxl,
        paddingHorizontal: spacing.md,
        minHeight: 48,
        maxHeight: 100,
        justifyContent: 'center',
        ...shadows.sm,
    },
    input: {
        fontSize: typography.sizes.md,
        color: theme.text.primary,
        paddingVertical: spacing.sm + 2,
    },
    sendButton: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.md,
    },
    sendButtonDisabled: {
        backgroundColor: theme.surfaceSecondary,
        opacity: 0.6,
    },
    sendButtonText: {
        fontSize: 20,
        color: '#FFFFFF',
    },
});
