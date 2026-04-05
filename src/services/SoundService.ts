// SoundService.ts
// Simple wrapper. In a real app we would use react-native-sound or expo-av.
// For now, we will just log, or maybe use a simple vibration if available.
import { Vibration } from 'react-native';

class SoundService {
    static play(soundName: 'roll' | 'move' | 'kill' | 'win' | 'click') {
        const timestamp = Date.now();
        console.log(`[SOUND_FX] Playing: ${soundName} at ${timestamp}`);

        try {
            switch (soundName) {
                case 'roll':
                    Vibration.vibrate(50);
                    break;
                case 'move':
                    // Tick
                    break;
                case 'kill':
                    Vibration.vibrate([0, 100, 50, 100]);
                    break;
                case 'win':
                    Vibration.vibrate([0, 200, 100, 200, 100, 200]);
                    break;
                case 'click':
                    Vibration.vibrate(10);
                    break;
            }
        } catch (e) {
            console.warn('[SOUND_FX] Vibration failed', e);
        }
    }
}

export default SoundService;
