import React, { useMemo } from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import Line from './Line';
import Box from './Box';
import { DotsAndBoxesState, MoveAction } from '../../game/DotsAndBoxesEngine';
import { useTheme } from '../../context/ThemeContext';

interface BoardProps {
    gameState: DotsAndBoxesState;
    onLinePress: (action: MoveAction) => void;
    myPlayerId: string;
}

const { width } = Dimensions.get('window');
const BOARD_PADDING = 20;

const Board: React.FC<BoardProps> = ({ gameState, onLinePress, myPlayerId }) => {
    const { rows, cols, horizontalLines, verticalLines, boxes, playerColors } = gameState;
    const { theme } = useTheme();

    // Calculate cell size based on screen width
    const availableWidth = width - (BOARD_PADDING * 4); // More padding for the container
    const CELL_SIZE = availableWidth / cols;

    // Dot Size
    const DOT_SIZE = 12;
    const offset = DOT_SIZE / 2;

    // Line container cross-axis size (must match Line.tsx: THICKNESS * 3)
    const LINE_THICKNESS = 12;

    const renderBoxes = () => {
        const boxViews = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const owner = boxes[r][c];
                boxViews.push(
                    <View
                        key={`box-${r}-${c}`}
                        style={{
                            position: 'absolute',
                            left: c * CELL_SIZE,
                            top: r * CELL_SIZE,
                        }}
                    >
                        <Box ownerColor={owner} size={CELL_SIZE} />
                    </View>
                );
            }
        }
        return boxViews;
    };

    const renderHorizontalLines = () => {
        const lines = [];
        for (let r = 0; r <= rows; r++) {
            for (let c = 0; c < cols; c++) {
                const owner = horizontalLines[r][c];
                const isDrawn = !!owner;
                lines.push(
                    <View
                        key={`h-${r}-${c}`}
                        style={{
                            position: 'absolute',
                            left: c * CELL_SIZE + offset,
                            top: r * CELL_SIZE + offset - (LINE_THICKNESS / 2),
                        }}
                    >
                        <Line
                            type="horizontal"
                            isDrawn={isDrawn}
                            cellSize={CELL_SIZE}
                            color={owner ? playerColors[owner] : undefined}
                            onPress={() => onLinePress({
                                type: 'horizontal',
                                row: r,
                                col: c,
                                player: myPlayerId
                            })}
                        />
                    </View>
                );
            }
        }
        return lines;
    };

    const renderVerticalLines = () => {
        const lines = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c <= cols; c++) {
                const owner = verticalLines[r][c];
                const isDrawn = !!owner;
                lines.push(
                    <View
                        key={`v-${r}-${c}`}
                        style={{
                            position: 'absolute',
                            left: c * CELL_SIZE + offset - (LINE_THICKNESS / 2),
                            top: r * CELL_SIZE + offset,
                        }}
                    >
                        <Line
                            type="vertical"
                            isDrawn={isDrawn}
                            cellSize={CELL_SIZE}
                            color={owner ? playerColors[owner] : undefined}
                            onPress={() => onLinePress({
                                type: 'vertical',
                                row: r,
                                col: c,
                                player: myPlayerId
                            })}
                        />
                    </View>
                );
            }
        }
        return lines;
    };

    const renderDots = () => {
        const dots = [];
        for (let r = 0; r <= rows; r++) {
            for (let c = 0; c <= cols; c++) {
                dots.push(
                    <View
                        key={`dot-${r}-${c}`}
                        style={[
                            styles.dot,
                            {
                                width: DOT_SIZE,
                                height: DOT_SIZE,
                                left: c * CELL_SIZE,
                                top: r * CELL_SIZE,
                                borderRadius: DOT_SIZE / 2,
                                backgroundColor: 'rgba(255,255,255,0.5)',
                            }
                        ]}
                    />
                );
            }
        }
        return dots;
    };

    return (
        <View style={[styles.container, { width: availableWidth + DOT_SIZE, height: rows * CELL_SIZE + DOT_SIZE }]}>
            {/* Boxes Layer - No touches needed */}
            <View
                pointerEvents="none"
                style={[styles.layer, { left: offset, top: offset }]}
            >
                {renderBoxes()}
            </View>

            {/* Lines Layer - Vertical first, then Horizontal on top for tap priority */}
            <View style={styles.layer}>
                {renderVerticalLines()}
                {renderHorizontalLines()}
            </View>

            {/* Dots Layer - Aesthetic only, must not block touches */}
            <View
                pointerEvents="none"
                style={styles.layer}
            >
                {renderDots()}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignSelf: 'center',
    },
    layer: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
    },
    dot: {
        position: 'absolute',
        zIndex: 20,
    }
});

export default React.memo(Board);
