
/**
 * Dots and Boxes Game Engine
 * Host-side logic for managing the 6x8 grid state.
 */

// Grid Dimensions: 8 Rows x 6 Cols of BOXES
// This means 9 Rows x 7 Cols of DOTS.
const ROWS = 8;
const COLS = 6;
const PLAYER_PROPERTIES = [
    'red', 'blue', 'green', 'yellow'
];

export interface DotsAndBoxesState {
    // Config
    rows: number;
    cols: number;

    // Grid State
    // horizontalLines[r][c] is the line above box [r][c]
    // Last row of horizontal lines is at index ROWS
    // Stores owner player ID or null if not drawn
    horizontalLines: (string | null)[][];

    // verticalLines[r][c] is the line to the left of box [r][c]
    // Last col of vertical lines is at index COLS
    // Stores owner player ID or null if not drawn
    verticalLines: (string | null)[][];

    // boxes[r][c] stores the player ID/Color who owns it, or null
    boxes: (string | null)[][];

    // Player State
    players: string[]; // Array of player IDs (never shrinks — keeps indices stable)
    removedPlayers: string[]; // IDs of players who left mid-game
    playerColors: { [id: string]: string }; // Map ID -> 'red', 'blue' etc.
    scores: { [id: string]: number };
    currentTurnIndex: number;
    winner: string | null;
    totalLinesDrawn: number;
}

export type MoveAction = {
    type: 'horizontal' | 'vertical';
    row: number;
    col: number;
    player: string;
};

const Engine = {
    ROWS,
    COLS,

    /**
     * Create initial game state
     * @param players Array of player IDs (e.g. ['device1', 'device2'])
     */
    createInitialState(players: string[]): DotsAndBoxesState {
        // Init Horizontal Lines: (ROWS + 1) x COLS
        const horizontalLines: (string | null)[][] = [];
        for (let r = 0; r <= ROWS; r++) {
            horizontalLines.push(new Array(COLS).fill(null));
        }

        // Init Vertical Lines: ROWS x (COLS + 1)
        const verticalLines: (string | null)[][] = [];
        for (let r = 0; r < ROWS; r++) {
            verticalLines.push(new Array(COLS + 1).fill(null));
        }

        // Init Boxes: ROWS x COLS
        const boxes: (string | null)[][] = [];
        for (let r = 0; r < ROWS; r++) {
            boxes.push(new Array(COLS).fill(null));
        }

        // Init Scores and Colors
        const scores: { [key: string]: number } = {};
        const playerColors: { [key: string]: string } = {};

        players.forEach((p, idx) => {
            scores[p] = 0;
            playerColors[p] = PLAYER_PROPERTIES[idx % PLAYER_PROPERTIES.length];
        });

        return {
            rows: ROWS,
            cols: COLS,
            horizontalLines,
            verticalLines,
            boxes,
            players,
            removedPlayers: [],
            playerColors,
            scores,
            currentTurnIndex: 0,
            winner: null,
            totalLinesDrawn: 0,
        };
    },

    /**
     * Process a move request
     * @param state Current state
     * @param move Move action
     * @returns New state or null if invalid
     */
    processMove(state: DotsAndBoxesState, move: MoveAction): DotsAndBoxesState | null {
        // Deep copy state to avoid mutation
        const newState = JSON.parse(JSON.stringify(state));
        const { type, row, col, player } = move;

        // 1. Validation
        if (state.winner) return null; // Game over

        // Ensure accurate turn
        const currentPlayerId = state.players[state.currentTurnIndex];
        if (currentPlayerId !== player) {
            console.log(`Invalid turn: ${player} tried but it's ${currentPlayerId}'s turn`);
            return null;
        }

        let lineAlreadyDrawn = false;

        if (type === 'horizontal') {
            if (row < 0 || row > ROWS || col < 0 || col >= COLS) return null; // Bounds
            if (newState.horizontalLines[row][col]) lineAlreadyDrawn = true;
            else newState.horizontalLines[row][col] = player; // Store owner ID
        } else {
            if (row < 0 || row >= ROWS || col < 0 || col > COLS) return null; // Bounds
            if (newState.verticalLines[row][col]) lineAlreadyDrawn = true;
            else newState.verticalLines[row][col] = player; // Store owner ID
        }

        if (lineAlreadyDrawn) return null; // Line exists

        newState.totalLinesDrawn++;

        // 2. Check Box Completion
        let boxesCompleted = 0;

        // Helper to check if a specific box is complete
        // Note: Using the copied state for checks
        const isBoxComplete = (r: number, c: number): boolean => {
            // Box [r][c] is bounded by:
            // Top: hLines[r][c]
            // Bottom: hLines[r+1][c]
            // Left: vLines[r][c]
            // Right: vLines[r][c+1]
            const top = !!newState.horizontalLines[r][c];
            const bottom = !!newState.horizontalLines[r + 1][c];
            const left = !!newState.verticalLines[r][c];
            const right = !!newState.verticalLines[r][c + 1];
            return top && bottom && left && right;
        };

        const playerColor = state.playerColors[player];

        if (type === 'horizontal') {
            // Horizontal line at [row][col]
            // It is the TOP of box [row][col] (if row < ROWS)
            if (row < ROWS) {
                if (isBoxComplete(row, col) && !newState.boxes[row][col]) {
                    newState.boxes[row][col] = playerColor;
                    boxesCompleted++;
                }
            }
            // It is the BOTTOM of box [row-1][col] (if row > 0)
            if (row > 0) {
                if (isBoxComplete(row - 1, col) && !newState.boxes[row - 1][col]) {
                    newState.boxes[row - 1][col] = playerColor;
                    boxesCompleted++;
                }
            }
        } else {
            // Vertical line at [row][col]
            // It is the LEFT of box [row][col] (if col < COLS)
            if (col < COLS) {
                if (isBoxComplete(row, col) && !newState.boxes[row][col]) {
                    newState.boxes[row][col] = playerColor;
                    boxesCompleted++;
                }
            }
            // It is the RIGHT of box [row][col-1] (if col > 0)
            if (col > 0) {
                if (isBoxComplete(row, col - 1) && !newState.boxes[row][col - 1]) {
                    newState.boxes[row][col - 1] = playerColor;
                    boxesCompleted++;
                }
            }
        }

        // 3. Update Scores & Turn
        if (boxesCompleted > 0) {
            newState.scores[player] += boxesCompleted;
            // BONUS TURN: Do NOT rotate turn index
        } else {
            // Standard Turn Rotation (skip removed players)
            let next = (newState.currentTurnIndex + 1) % newState.players.length;
            const maxIter = newState.players.length;
            let iter = 0;
            while (newState.removedPlayers.includes(newState.players[next]) && iter < maxIter) {
                next = (next + 1) % newState.players.length;
                iter++;
            }
            newState.currentTurnIndex = next;
        }

        // 4. Check Win Condition
        const totalBoxes = ROWS * COLS;
        const totalPossibleLines = ((ROWS + 1) * COLS) + (ROWS * (COLS + 1));
        const totalScore = (Object.values(newState.scores) as number[]).reduce((a, b) => a + b, 0);

        // Check either all boxes filled or all lines drawn (redundancy)
        if (totalScore >= totalBoxes || newState.totalLinesDrawn >= totalPossibleLines) {
            // Find winner
            let maxScore = -1;
            let winners: string[] = [];

            // Check scores logic
            for (const p of newState.players) {
                if (newState.scores[p] > maxScore) {
                    maxScore = newState.scores[p];
                    winners = [p];
                } else if (newState.scores[p] === maxScore) {
                    winners.push(p);
                }
            }

            if (winners.length > 1) {
                newState.winner = 'Draw';
            } else {
                newState.winner = newState.playerColors[winners[0]];
            }
        }

        return newState;
    },

    /**
     * Handles a player leaving the game mid-match.
     * The player is added to removedPlayers so their turns are skipped.
     * Their existing lines and boxes remain untouched.
     * If only 1 active player remains, they auto-win.
     */
    handlePlayerLeave(state: DotsAndBoxesState, playerId: string): DotsAndBoxesState {
        const newState: DotsAndBoxesState = JSON.parse(JSON.stringify(state));

        const playerIndex = newState.players.indexOf(playerId);
        if (playerIndex === -1) return newState; // Not in game
        if (newState.removedPlayers.includes(playerId)) return newState; // Already removed

        // Add to removed list
        newState.removedPlayers.push(playerId);

        // Count active players
        const activePlayers = newState.players.filter(p => !newState.removedPlayers.includes(p));

        if (activePlayers.length <= 1) {
            // Auto-win: last player standing
            if (activePlayers.length === 1) {
                newState.winner = newState.playerColors[activePlayers[0]];
            } else {
                newState.winner = 'Draw'; // Everyone left
            }
            return newState;
        }

        // If it was the removed player's turn, advance to next active player
        if (newState.currentTurnIndex === playerIndex) {
            let next = (newState.currentTurnIndex + 1) % newState.players.length;
            const maxIter = newState.players.length;
            let iter = 0;
            while (newState.removedPlayers.includes(newState.players[next]) && iter < maxIter) {
                next = (next + 1) % newState.players.length;
                iter++;
            }
            newState.currentTurnIndex = next;
        }

        return newState;
    },

    /**
     * Get list of active (non-removed) player IDs
     */
    getActivePlayers(state: DotsAndBoxesState): string[] {
        return state.players.filter(p => !state.removedPlayers.includes(p));
    }
};

export default Engine;
