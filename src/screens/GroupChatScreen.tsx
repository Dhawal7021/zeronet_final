import React, { useCallback, useRef, useState, useEffect } from 'react';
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
    BackHandler,
    Modal,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { NavigationProp, GroupMessage } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useWifiGroup } from '../context/WifiGroupContext';
import { spacing, typography, borderRadius, shadows } from '../theme/theme';

export default function GroupChatScreen({ navigation }: { navigation: NavigationProp }): React.JSX.Element {
    const { theme, isDark } = useTheme();
    const {
        isHost,
        isConnected,
        hostIp,
        connectedClients,
        hostInfo,
        deviceId,
        deviceName,
        groupMessages,
        sendGroupMessage,
        disconnect,
        stopHosting,
    } = useWifiGroup();

    const [inputText, setInputText] = useState('');
    const [showMembers, setShowMembers] = useState(false);
    const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
    const flatListRef = useRef<FlatList>(null);

    const styles = createStyles(theme, isDark);

    // Handle back button
    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            setShowLeaveConfirm(true);
            return true;
        });
        return () => backHandler.remove();
    }, []);

    // Navigate away if disconnected
    useEffect(() => {
        if (!isConnected) {
            navigation.navigate('GroupModeSelection');
        }
    }, [isConnected, navigation]);

    const handleSend = useCallback(async () => {
        if (!inputText.trim() || !isConnected) return;

        try {
            await sendGroupMessage(inputText.trim());
            setInputText('');
        } catch (e) {
            console.error('Failed to send message:', e);
        }
    }, [inputText, isConnected, sendGroupMessage]);

    const handleLeave = useCallback(async () => {
        setShowLeaveConfirm(false);

        if (isHost) {
            await stopHosting();
        } else {
            await disconnect();
        }

        navigation.navigate('Home');
    }, [isHost, stopHosting, disconnect, navigation]);

    const formatTime = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getMemberCount = () => {
        // Host + clients
        return connectedClients.length + 1;
    };

    const getAllMembers = () => {
        const members = [
            {
                id: deviceId,
                name: deviceName + (isHost ? ' (You - Host)' : ' (You)'),
                ip: hostIp || '',
                isHost: isHost,
                isMe: true,
            },
        ];

        if (!isHost && hostInfo) {
            members.unshift({
                id: hostInfo.id,
                name: hostInfo.name + ' (Host)',
                ip: hostInfo.ip,
                isHost: true,
                isMe: false,
            });
        }

        connectedClients.forEach(client => {
            if (client.id !== deviceId) {
                members.push({
                    ...client,
                    name: client.name,
                    isMe: false,
                });
            }
        });

        return members;
    };

    const renderMessage = ({ item }: { item: GroupMessage }) => {
        const isMyMessage = item.senderId === deviceId;
        const isSystemMessage = item.isSystem;

        if (isSystemMessage) {
            return (
                <View style={styles.systemMessageContainer}>
                    <Text style={styles.systemMessageText}>{item.text}</Text>
                </View>
            );
        }

        return (
            <Animated.View style={[
                styles.messageBubble,
                isMyMessage ? styles.messageSent : styles.messageReceived,
            ]}>
                {!isMyMessage && (
                    <Text style={styles.senderName}>{item.senderName}</Text>
                )}
                <Text style={[
                    styles.messageText,
                    isMyMessage ? styles.textSent : styles.textReceived
                ]}>
                    {item.text}
                </Text>
                <Text style={[
                    styles.messageTime,
                    isMyMessage ? styles.timeSent : styles.timeReceived
                ]}>
                    {formatTime(item.timestamp)}
                </Text>
            </Animated.View>
        );
    };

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
                        onPress={() => setShowLeaveConfirm(true)}>
                        <Text style={styles.backButtonText}>←</Text>
                    </TouchableOpacity>

                    <View style={styles.headerCenter}>
                        <View style={styles.groupIconContainer}>
                            <View style={styles.groupIcon}>
                                <Text style={styles.groupIconText}>👥</Text>
                            </View>
                            <View style={styles.memberCountBadge}>
                                <Text style={styles.memberCountText}>{getMemberCount()}</Text>
                            </View>
                        </View>
                        <View style={styles.headerInfo}>
                            <Text style={styles.headerTitle}>Group Chat</Text>
                            <Text style={styles.headerStatus}>
                                {isHost ? `Hosting • ${connectedClients.length} members` : 'Connected'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.headerActions}>
                        <TouchableOpacity
                            style={styles.headerButton}
                            onPress={() => setShowMembers(true)}>
                            <Text style={styles.headerButtonText}>👤</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.headerButton, styles.leaveButton]}
                            onPress={() => setShowLeaveConfirm(true)}>
                            <Text style={styles.leaveButtonText}>✕</Text>
                        </TouchableOpacity>
                    </View>
                </LinearGradient>

                {/* Messages */}
                <FlatList
                    ref={flatListRef}
                    data={groupMessages}
                    keyExtractor={item => item.id}
                    style={styles.messagesList}
                    contentContainerStyle={styles.messagesContent}
                    inverted={false}
                    onContentSizeChange={() => {
                        setTimeout(() => {
                            flatListRef.current?.scrollToEnd({ animated: true });
                        }, 100);
                    }}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <View style={styles.emptyIcon}>
                                <Text style={styles.emptyIconText}>👋</Text>
                            </View>
                            <Text style={styles.emptyTitle}>Welcome to Group Chat!</Text>
                            <Text style={styles.emptyText}>
                                {isHost
                                    ? 'Share your hotspot with others to let them join.'
                                    : 'Say hello to everyone!'}
                            </Text>
                        </View>
                    }
                    renderItem={renderMessage}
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

            {/* Members Modal */}
            <Modal visible={showMembers} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Group Members</Text>
                            <TouchableOpacity
                                onPress={() => setShowMembers(false)}
                                style={styles.modalClose}>
                                <Text style={styles.modalCloseText}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        {getAllMembers().map((member: any) => (
                            <View key={member.id} style={styles.memberItem}>
                                <View style={[
                                    styles.memberAvatar,
                                    member.isHost && styles.memberAvatarHost,
                                    member.isMe && styles.memberAvatarMe,
                                ]}>
                                    <Text style={styles.memberAvatarText}>
                                        {member.name.charAt(0).toUpperCase()}
                                    </Text>
                                </View>
                                <View style={styles.memberInfo}>
                                    <Text style={styles.memberName}>{member.name}</Text>
                                    {member.ip && (
                                        <Text style={styles.memberIp}>{member.ip}</Text>
                                    )}
                                </View>
                                {member.isHost && (
                                    <View style={styles.hostBadge}>
                                        <Text style={styles.hostBadgeText}>HOST</Text>
                                    </View>
                                )}
                            </View>
                        ))}

                        <TouchableOpacity
                            style={styles.modalButton}
                            onPress={() => setShowMembers(false)}>
                            <Text style={styles.modalButtonText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Leave Confirmation Modal */}
            <Modal visible={showLeaveConfirm} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalIcon}>
                            <Text style={styles.modalIconText}>
                                {isHost ? '⚠️' : '👋'}
                            </Text>
                        </View>
                        <Text style={styles.modalTitle}>
                            {isHost ? 'End Group Chat?' : 'Leave Group?'}
                        </Text>
                        <Text style={styles.modalMessage}>
                            {isHost
                                ? 'This will disconnect all members from the group.'
                                : 'You will be disconnected from the group chat.'}
                        </Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.modalSecondaryButton}
                                onPress={() => setShowLeaveConfirm(false)}>
                                <Text style={styles.modalSecondaryText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalPrimaryButton, styles.modalDangerButton]}
                                onPress={handleLeave}>
                                <Text style={styles.modalPrimaryText}>
                                    {isHost ? 'End Group' : 'Leave'}
                                </Text>
                            </TouchableOpacity>
                        </View>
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
    groupIconContainer: {
        position: 'relative',
    },
    groupIcon: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    groupIconText: {
        fontSize: 18,
    },
    memberCountBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        backgroundColor: '#22C55E',
        borderRadius: borderRadius.full,
        width: 18,
        height: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    memberCountText: {
        fontSize: 10,
        fontWeight: typography.weights.bold,
        color: '#FFFFFF',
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
    leaveButton: {
        backgroundColor: 'rgba(239, 68, 68, 0.25)',
    },
    leaveButtonText: {
        fontSize: 14,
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
        paddingHorizontal: spacing.xl,
    },
    systemMessageContainer: {
        alignItems: 'center',
        marginVertical: spacing.sm,
    },
    systemMessageText: {
        fontSize: typography.sizes.xs,
        color: theme.text.tertiary,
        backgroundColor: theme.surfaceSecondary,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.full,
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
    senderName: {
        fontSize: typography.sizes.xs,
        fontWeight: typography.weights.semibold,
        color: theme.primary,
        marginBottom: 3,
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
        maxHeight: '80%',
        ...shadows.xl,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    modalClose: {
        width: 32,
        height: 32,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalCloseText: {
        fontSize: 14,
        color: theme.text.secondary,
    },
    modalIcon: {
        width: 64,
        height: 64,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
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
        marginBottom: spacing.sm,
    },
    modalMessage: {
        fontSize: typography.sizes.md,
        color: theme.text.secondary,
        textAlign: 'center',
        marginBottom: spacing.lg,
        lineHeight: 22,
    },
    modalActions: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    modalPrimaryButton: {
        flex: 1,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
        alignItems: 'center',
    },
    modalDangerButton: {
        backgroundColor: theme.error,
    },
    modalPrimaryText: {
        color: '#FFFFFF',
        fontWeight: typography.weights.semibold,
        fontSize: typography.sizes.md,
    },
    modalSecondaryButton: {
        flex: 1,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        alignItems: 'center',
    },
    modalSecondaryText: {
        color: theme.text.secondary,
        fontWeight: typography.weights.medium,
        fontSize: typography.sizes.md,
    },
    modalButton: {
        marginTop: spacing.lg,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
        alignItems: 'center',
    },
    modalButtonText: {
        color: '#FFFFFF',
        fontWeight: typography.weights.semibold,
        fontSize: typography.sizes.md,
    },
    memberItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        gap: spacing.md,
    },
    memberAvatar: {
        width: 44,
        height: 44,
        borderRadius: borderRadius.full,
        backgroundColor: theme.surfaceSecondary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    memberAvatarHost: {
        backgroundColor: theme.primary + '20',
    },
    memberAvatarMe: {
        backgroundColor: theme.online + '20',
    },
    memberAvatarText: {
        fontSize: typography.sizes.lg,
        fontWeight: typography.weights.semibold,
        color: theme.text.primary,
    },
    memberInfo: {
        flex: 1,
    },
    memberName: {
        fontSize: typography.sizes.md,
        fontWeight: typography.weights.medium,
        color: theme.text.primary,
    },
    memberIp: {
        fontSize: typography.sizes.xs,
        color: theme.text.tertiary,
        marginTop: 2,
    },
    hostBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
        backgroundColor: theme.primary,
    },
    hostBadgeText: {
        fontSize: 10,
        fontWeight: typography.weights.bold,
        color: '#FFFFFF',
    },
});
