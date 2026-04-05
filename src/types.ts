export type ScreenName = 'Home' | 'Connection' | 'Chat' | 'Games' | 'TicTacToe' | 'RPS' | 'MultiplayerGames' | 'DotsAndBoxesLobby' | 'DotsAndBoxes' | 'GroupModeSelection' | 'GroupSetup' | 'GroupChat';

export type GroupSetupMode = 'host' | 'client';

export type NavigationProp = {
    navigate: (screen: ScreenName, params?: any) => void;
    goBack?: () => void;
};

export interface ChatMessage {
    id: string;
    text: string;
    sender: string;
    timestamp: number;
    isSent: boolean;
}

export interface GroupMember {
    id: string;
    name: string;
    ip: string;
    isHost: boolean;
    joinedAt: number;
}

export interface GroupMessage {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    timestamp: number;
    isSystem?: boolean;
}
