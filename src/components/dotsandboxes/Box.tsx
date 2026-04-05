import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated } from 'react-native';

interface BoxProps {
    ownerColor: string | null;
    size: number;
}

const Box: React.FC<BoxProps> = ({ ownerColor, size }) => {
    const scaleAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (ownerColor) {
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                tension: 50,
                friction: 7,
            }).start();
        } else {
            scaleAnim.setValue(0);
        }
    }, [ownerColor]);

    if (!ownerColor) return null;

    return (
        <View style={[styles.container, { width: size, height: size }]}>
            <Animated.View
                style={[
                    styles.box,
                    {
                        backgroundColor: ownerColor,
                        transform: [{ scale: scaleAnim }],
                        opacity: 0.6 // Semi-transparent
                    }
                ]}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute',
        zIndex: 1, // Behind lines (zIndex 10)
    },
    box: {
        width: '90%',
        height: '90%',
        borderRadius: 4,
    }
});

export default React.memo(Box);
