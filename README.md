# ZeroNet - Offline Bluetooth Chat & Games

ZeroNet is a premium, offline-first react native application that enables peer-to-peer communication and multiplayer gaming via Bluetooth Classic. It features a modern Cyberpunk-inspired UI, smooth animations, and a robust modular architecture.

## 🚀 Features

### 🔵 Connectivity
- **Offline Peer-to-Peer**: Connect directly to nearby devices without Internet/Wi-Fi.
- **Host/Join Modes**: Easily host a session or scan to join one.
- **Auto-Reconnect**: Seamless handling of connection drops.

### 💬 Real-Time Chat
- **Persistent Messaging**: Chat history is preserved even when navigating between screens.
- **Secure Local Protocol**: Messages travel directly device-to-device.

### 🎮 Multiplayer Games
- **Tic-Tac-Toe**: Classic 3x3 strategy game with real-time move synchronization.
- **Rock-Paper-Scissors**: Fast-paced duel with synchronized reveal.

### 🎨 Premium UI/UX
- **Cyberpunk Theme**: High-contrast dark mode with neon cyan and violet accents.
- **Smooth Animations**: Native stack transitions and entry animations.
- **ZeroNet Identity**: Custom branding and assets.

## 🛠️ Tech Stack & Architecture

The codebase has been refactored into a scalable, modular architecture:

- **Framework**: React Native 0.76 + TypeScript
- **Navigation**: React Navigation v6 (Native Stack)
- **State Management**: React Context API (`BluetoothContext`)
- **Bluetooth**: `react-native-bluetooth-classic`

### Directory Structure
```text
src/
  ├── assets/           # Images and static assets
  ├── components/       # Reusable UI components
  ├── context/          # Global State (BluetoothContext.tsx)
  ├── navigation/       # Navigation Config (AppNavigator.tsx)
  ├── screens/          # Screen Components (Home, Chat, Games...)
  ├── services/         # Bluetooth Logic (BluetoothService.js)
  ├── theme/            # Design System (colors, typography)
  └── utils/            # Helpers & Message Protocol
```

## 🏃 Getting Started

### Prerequisites
- Node.js >= 18
- JDK 17
- Android Studio (for Android SDK)
- **Physical Device**: Bluetooth Classic *does not* work on emulators.

### Installation

1. **Clone & Install**
   ```bash
   git clone https://github.com/Dhawal7021/ZeroNet-chat-and-play-.git
   cd ZeroNet
   npm install
   ```

2. **Run on Android**
   Connect your physical Android device via USB debugging.
   ```bash
   npx react-native run-android
   ```

## 📖 Usage Guide

1. **Connect**:
   - Device A: Tap **Scan & Connect** -> **Start Hosting**.
   - Device B: Tap **Scan & Connect** -> **Scan Devices** -> Select Device A.
2. **Chat**:
   - Tap **Chats** on the Home Screen.
   - Send messages in real-time.
3. **Play**:
   - Tap **Games** on the Home Screen.
   - Choose **Tic-Tac-Toe** or **Rock-Paper-Scissors**.

## 🐛 Troubleshooting

- **Build Errors**: If you see Kotlin/Gradle errors, run `cd android && gradlew clean` and try again.
- **Keyboard Overlay**: If the keyboard covers the chat input, ensure your `AndroidManifest.xml` has `windowSoftInputMode="adjustResize"`.
- **Permissions**: Grant "Nearby Devices" permission on Android 12+ when prompted.

## 👤 Author

**Dhawal7021**
- GitHub: [@Dhawal7021](https://github.com/Dhawal7021)

---
*Built with ❤️ using React Native.*
