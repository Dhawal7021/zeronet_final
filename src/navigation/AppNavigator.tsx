import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import ConnectionScreen from '../screens/ConnectionScreen';
import ChatScreen from '../screens/ChatScreen';
import GamesScreen from '../screens/GamesScreen';
import TicTacToeScreen from '../screens/TicTacToeScreen';
import RPSScreen from '../screens/RPSScreen';
import MultiplayerGamesScreen from '../screens/MultiplayerGamesScreen';
import DotsAndBoxesLobbyScreen from '../screens/DotsAndBoxesLobbyScreen';
import DotsAndBoxesScreen from '../screens/DotsAndBoxesScreen';
import GroupModeSelectionScreen from '../screens/GroupModeSelectionScreen';
import GroupSetupScreen from '../screens/GroupSetupScreen';
import GroupChatScreen from '../screens/GroupChatScreen';
import { useTheme } from '../context/ThemeContext';
import { ScreenName, GroupSetupMode } from '../types';

export type RootStackParamList = {
    Home: undefined;
    Connection: undefined;
    Chat: undefined;
    Games: undefined;
    TicTacToe: undefined;
    RPS: undefined;
    MultiplayerGames: undefined;
    DotsAndBoxesLobby: undefined;
    DotsAndBoxes: { playerIds: string[]; playerNames: { [id: string]: string } };
    GroupModeSelection: undefined;
    GroupSetup: { mode: GroupSetupMode };
    GroupChat: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
    const { theme, isDark } = useTheme();

    const navigationTheme = {
        ...(isDark ? DarkTheme : DefaultTheme),
        colors: {
            ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
            background: theme.background,
            card: theme.surface,
            text: theme.text.primary,
            border: theme.border,
            primary: theme.primary,
        },
    };

    return (
        <NavigationContainer theme={navigationTheme}>
            <Stack.Navigator
                initialRouteName="Home"
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: theme.background },
                    animation: 'slide_from_right',
                }}>
                <Stack.Screen name="Home" component={HomeScreen} />
                <Stack.Screen name="Connection" component={ConnectionScreen} />
                <Stack.Screen name="Chat" component={ChatScreen} />
                <Stack.Screen name="Games" component={GamesScreen} />
                <Stack.Screen name="TicTacToe" component={TicTacToeScreen} />
                <Stack.Screen name="RPS" component={RPSScreen} />
                <Stack.Screen name="MultiplayerGames" component={MultiplayerGamesScreen} />
                <Stack.Screen name="DotsAndBoxesLobby" component={DotsAndBoxesLobbyScreen} />
                <Stack.Screen name="DotsAndBoxes" component={DotsAndBoxesScreen} />
                <Stack.Screen name="GroupModeSelection" component={GroupModeSelectionScreen} />
                <Stack.Screen name="GroupSetup" component={GroupSetupScreen} />
                <Stack.Screen name="GroupChat" component={GroupChatScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

