import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Animated, Easing } from 'react-native';
import { shadows, borderRadius } from '../theme/theme';

interface DiceProps {
    value: number | null;
    isRolling: boolean;
    color: string;
    size?: number;
}

export const Dice = ({ value, isRolling, color, size = 60 }: DiceProps) => {
    const rotateAnim = useRef(new Animated.Value(0)).current;
    const spinAnim = useRef<Animated.CompositeAnimation | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const [displayValue, setDisplayValue] = useState(1);

    useEffect(() => {
        // Ensure any previous interval/animation is cleared first
        if (!isRolling) {
            // stop if currently spinning
            // safe check if stop exists on current (it involves type casting if strict, but standard ref access is fine)
            if (spinAnim.current) {
                spinAnim.current.stop();
                spinAnim.current = null;
            }

            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            rotateAnim.setValue(0);
            if (value) setDisplayValue(value);
            return; // nothing more
        }

        // At this point isRolling === true
        // Prevent double-start
        if (!spinAnim.current) {
            spinAnim.current = Animated.loop(
                Animated.timing(rotateAnim, {
                    toValue: 1,
                    duration: 200,
                    easing: Easing.linear,
                    useNativeDriver: true
                })
            );
            spinAnim.current.start();
        }

        // Ensure we clear any previous interval before creating a new one
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }
        intervalRef.current = setInterval(() => {
            setDisplayValue(Math.floor(Math.random() * 6) + 1);
        }, 100);

        // cleanup on unmount or when isRolling toggles
        return () => {
            if (spinAnim.current) {
                spinAnim.current.stop();
            }
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            // keep spinAnim.current as it may be re-used, or explicitly set to null if you prefer
            spinAnim.current = null;
        };
    }, [isRolling, value]);

    // Update display when value changes (and not rolling)
    useEffect(() => {
        if (!isRolling && value) {
            setDisplayValue(value);
        }
    }, [value, isRolling]);

    const renderDots = (num: number) => {
        const dots = [];
        const dotStyle = { width: size / 5, height: size / 5, borderRadius: size / 10, backgroundColor: '#000' };

        // Positions for 3x3 grid
        const pos = {
            tl: { top: '10%', left: '10%' },
            tc: { top: '10%', left: '40%' },
            tr: { top: '10%', right: '10%' },

            ml: { top: '40%', left: '10%' },
            mc: { top: '40%', left: '40%' },
            mr: { top: '40%', right: '10%' },

            bl: { bottom: '10%', left: '10%' },
            bc: { bottom: '10%', left: '40%' },
            br: { bottom: '10%', right: '10%' }
        };

        const Dot = ({ p }: { p: any }) => <View style={[styles.dot, dotStyle, p]} />;

        if (num === 1) {
            dots.push(<Dot key="1" p={pos.mc} />);
        } else if (num === 2) {
            dots.push(<Dot key="1" p={pos.tl} />, <Dot key="2" p={pos.br} />);
        } else if (num === 3) {
            dots.push(<Dot key="1" p={pos.tl} />, <Dot key="2" p={pos.mc} />, <Dot key="3" p={pos.br} />);
        } else if (num === 4) {
            dots.push(<Dot key="1" p={pos.tl} />, <Dot key="2" p={pos.tr} />, <Dot key="3" p={pos.bl} />, <Dot key="4" p={pos.br} />);
        } else if (num === 5) {
            dots.push(<Dot key="1" p={pos.tl} />, <Dot key="2" p={pos.tr} />, <Dot key="3" p={pos.mc} />, <Dot key="4" p={pos.bl} />, <Dot key="5" p={pos.br} />);
        } else if (num === 6) {
            dots.push(<Dot key="1" p={pos.tl} />, <Dot key="2" p={pos.tr} />, <Dot key="3" p={pos.ml} />, <Dot key="4" p={pos.mr} />, <Dot key="5" p={pos.bl} />, <Dot key="6" p={pos.br} />);
        }
        return dots;
    };

    const spin = rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg']
    });

    return (
        <View style={[styles.container, { width: size, height: size }]}>
            <Animated.View style={[
                styles.diceData,
                {
                    width: size,
                    height: size,
                    backgroundColor: '#fff', // Dice is usually white
                    transform: [{ rotate: spin }],
                    borderColor: color, // Border matches player turn
                    borderWidth: 2
                }
            ]}>
                {renderDots(displayValue)}
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.md,
    },
    diceData: {
        borderRadius: 12, // Rounded Cube
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    dot: {
        position: 'absolute',
        backgroundColor: 'black'
    }
});
