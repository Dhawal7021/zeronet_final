import React, { useEffect, useRef } from 'react';
import { StyleSheet, TouchableOpacity, View, Animated } from 'react-native';

interface LineProps {
    type: 'horizontal' | 'vertical';
    isDrawn: boolean;
    onPress: () => void;
    cellSize: number;
    color?: string; // Color of the line if drawn
}

const Line: React.FC<LineProps> = ({ type, isDrawn, onPress, cellSize, color = 'rgba(255,255,255,0.9)' }) => {
    // Hit slop to make lines easier to tap
    const hitSlop = { top: 15, bottom: 15, left: 15, right: 15 };

    const scaleAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isDrawn) {
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                tension: 50,
                friction: 7
            }).start();
        } else {
            scaleAnim.setValue(0);
        }
    }, [isDrawn]);

    const THICKNESS = 4;
    const LENGTH = cellSize;
    const CONTAINER_SIZE = Math.round(THICKNESS * 3); // Touch target cross-axis size

    if (isDrawn) {
        // Drawn line: animate with spring, show in player color
        const drawnStyle = [
            styles.line,
            {
                backgroundColor: color,
                width: type === 'horizontal' ? LENGTH : THICKNESS,
                height: type === 'horizontal' ? THICKNESS : LENGTH,
                transform: [
                    { scaleX: type === 'horizontal' ? scaleAnim : 1 },
                    { scaleY: type === 'vertical' ? scaleAnim : 1 },
                ],
                shadowColor: color,
                shadowOpacity: 0.6,
                shadowRadius: 4,
                elevation: 3,
            },
        ];

        return (
            <TouchableOpacity
                onPress={onPress}
                disabled={true}
                hitSlop={hitSlop}
                style={[
                    type === 'horizontal' ? styles.horizontalContainer : styles.verticalContainer,
                    {
                        width: type === 'horizontal' ? LENGTH : CONTAINER_SIZE,
                        height: type === 'vertical' ? LENGTH : CONTAINER_SIZE,
                    }
                ]}
            >
                <Animated.View style={drawnStyle} />
            </TouchableOpacity>
        );
    }

    // Undrawn line: visible faint guide, NO scale transform (so it's actually visible)
    const undrawnStyle = [
        styles.line,
        {
            backgroundColor: 'rgba(255,255,255,0.15)',
            width: type === 'horizontal' ? LENGTH : 2,
            height: type === 'horizontal' ? 2 : LENGTH,
        },
    ];

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={false}
            hitSlop={hitSlop}
            style={[
                type === 'horizontal' ? styles.horizontalContainer : styles.verticalContainer,
                {
                    width: type === 'horizontal' ? LENGTH : CONTAINER_SIZE,
                    height: type === 'vertical' ? LENGTH : CONTAINER_SIZE,
                }
            ]}
        >
            <View style={undrawnStyle} />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    horizontalContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    verticalContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    line: {
        borderRadius: 4,
    }
});

export default React.memo(Line);
