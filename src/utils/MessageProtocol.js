/**
 * ZeroNet Message Protocol
 * All communication uses JSON strings with the following schema:
 * {
 *   "type": "chat" | "tictactoe" | "rps" | "system",
 *   "payload": {},
 *   "timestamp": number
 * }
 */

const MESSAGE_TYPES = {
  CHAT: 'chat',
  TICTACTOE: 'tictactoe',
  RPS: 'rps',
  DOTS_AND_BOXES: 'dots_and_boxes',
  SYSTEM: 'system',
  GROUP_CHAT: 'group_chat',
  GROUP_SYSTEM: 'group_system',
};

/**
 * Creates a message object
 * @param {string} type - Message type (chat, tictactoe, rps, system)
 * @param {object} payload - Message payload data
 * @returns {object} Message object
 */
function createMessage(type, payload) {
  if (!Object.values(MESSAGE_TYPES).includes(type)) {
    throw new Error(`Invalid message type: ${type}`);
  }

  return {
    type,
    payload: payload || {},
    timestamp: Date.now(),
  };
}

/**
 * Serializes a message object to JSON string
 * @param {object} message - Message object
 * @returns {string} JSON string
 */
function serializeMessage(message) {
  try {
    return JSON.stringify(message);
  } catch (e) {
    console.error('Failed to serialize message', e);
    throw new Error('Invalid message format');
  }
}

/**
 * Parses a JSON string to message object
 * @param {string} jsonString - JSON string
 * @returns {object|null} Message object or null if invalid
 */
function parseMessage(jsonString) {
  if (!jsonString || typeof jsonString !== 'string') {
    return null;
  }

  try {
    const message = JSON.parse(jsonString.trim());

    // Validate message structure
    if (!message.type || !message.payload || typeof message.timestamp !== 'number') {
      console.warn('Invalid message structure:', message);
      return null;
    }

    // Validate message type
    if (!Object.values(MESSAGE_TYPES).includes(message.type)) {
      console.warn('Unknown message type:', message.type);
      return null;
    }

    return message;
  } catch (e) {
    console.warn('Failed to parse message JSON', e, jsonString);
    return null;
  }
}

/**
 * Creates a chat message
 * @param {string} text - Chat message text
 * @param {string} sender - Sender name/ID (optional)
 * @returns {string} Serialized JSON message
 */
function createChatMessage(text, sender = 'You') {
  const message = createMessage(MESSAGE_TYPES.CHAT, {
    text: String(text || ''),
    sender: String(sender),
  });
  return serializeMessage(message);
}

/**
 * Creates a Tic-Tac-Toe move message
 * @param {number} row - Row index (0-2)
 * @param {number} col - Column index (0-2)
 * @param {string} player - Player symbol ('X' or 'O')
 * @returns {string} Serialized JSON message
 */
function createTicTacToeMove(row, col, player) {
  const message = createMessage(MESSAGE_TYPES.TICTACTOE, {
    action: 'move',
    row: Number(row),
    col: Number(col),
    player: String(player),
  });
  return serializeMessage(message);
}

/**
 * Creates a Tic-Tac-Toe game state message
 * @param {Array<Array<string>>} board - 3x3 board state
 * @param {string} currentPlayer - Current player ('X' or 'O')
 * @param {string} status - Game status ('playing', 'win', 'draw')
 * @returns {string} Serialized JSON message
 */
function createTicTacToeState(board, currentPlayer, status = 'playing') {
  const message = createMessage(MESSAGE_TYPES.TICTACTOE, {
    action: 'state',
    board: board || [[null, null, null], [null, null, null], [null, null, null]],
    currentPlayer: String(currentPlayer),
    status: String(status),
  });
  return serializeMessage(message);
}

/**
 * Creates a Tic-Tac-Toe symbol selection message
 * @param {string} symbol - Selected symbol ('X' or 'O')
 * @returns {string} Serialized JSON message
 */
function createTicTacToeSymbolSelect(symbol) {
  const message = createMessage(MESSAGE_TYPES.TICTACTOE, {
    action: 'symbol_select',
    symbol: String(symbol),
  });
  return serializeMessage(message);
}

/**
 * Creates a Tic-Tac-Toe reset request message
 * @returns {string} Serialized JSON message
 */
function createTicTacToeResetRequest() {
  const message = createMessage(MESSAGE_TYPES.TICTACTOE, {
    action: 'reset_request',
  });
  return serializeMessage(message);
}

/**
 * Creates a Tic-Tac-Toe reset response message
 * @param {boolean} accept - Whether reset is accepted
 * @returns {string} Serialized JSON message
 */
function createTicTacToeResetResponse(accept) {
  const message = createMessage(MESSAGE_TYPES.TICTACTOE, {
    action: 'reset_response',
    accept: Boolean(accept),
  });
  return serializeMessage(message);
}

/**
 * Creates a Tic-Tac-Toe game sync message for initial state
 * @param {object} scores - Score object { me: number, opponent: number }
 * @returns {string} Serialized JSON message
 */
function createTicTacToeSync(scores) {
  const message = createMessage(MESSAGE_TYPES.TICTACTOE, {
    action: 'sync_start',
    scores: scores || { me: 0, opponent: 0 },
  });
  return serializeMessage(message);
}

/**
 * Creates a Rock-Paper-Scissors move message
 * @param {string} move - Player move ('rock', 'paper', 'scissors')
 * @returns {string} Serialized JSON message
 */
function createRPSMove(move) {
  const validMoves = ['rock', 'paper', 'scissors'];
  if (!validMoves.includes(move)) {
    throw new Error(`Invalid RPS move: ${move}`);
  }

  const message = createMessage(MESSAGE_TYPES.RPS, {
    action: 'move',
    move: String(move),
  });
  return serializeMessage(message);
}

/**
 * Creates a Rock-Paper-Scissors result message
 * @param {string} player1Move - Player 1 move
 * @param {string} player2Move - Player 2 move
 * @param {string} winner - Winner ('player1', 'player2', 'draw')
 * @returns {string} Serialized JSON message
 */
function createRPSResult(player1Move, player2Move, winner) {
  const message = createMessage(MESSAGE_TYPES.RPS, {
    action: 'result',
    player1Move: String(player1Move),
    player2Move: String(player2Move),
    winner: String(winner),
  });
  return serializeMessage(message);
}

/**
 * Creates a system message
 * @param {string} event - System event ('connected', 'disconnected', 'error')
 * @param {object} data - Additional data
 * @returns {string} Serialized JSON message
 */
function createSystemMessage(event, data = {}) {
  const message = createMessage(MESSAGE_TYPES.SYSTEM, {
    event: String(event),
    ...data,
  });
  return serializeMessage(message);
}

/**
 * Creates a game ready notification message
 * @param {string} gameType - Game type ('tictactoe', 'rps')
 * @returns {string} Serialized JSON message
 */
function createGameReady(gameType) {
  const type = gameType === 'tictactoe' ? MESSAGE_TYPES.TICTACTOE : MESSAGE_TYPES.RPS;
  const message = createMessage(type, {
    action: 'game_ready',
  });
  return serializeMessage(message);
}

/**
 * Creates a game ready acknowledgment message
 * @param {string} gameType - Game type ('tictactoe', 'rps')
 * @returns {string} Serialized JSON message
 */
function createGameReadyAck(gameType) {
  const type = gameType === 'tictactoe' ? MESSAGE_TYPES.TICTACTOE : MESSAGE_TYPES.RPS;
  const message = createMessage(type, {
    action: 'game_ready_ack',
  });
  return serializeMessage(message);
}

// ============ GROUP CHAT MESSAGES ============

/**
 * Creates a group chat message
 * @param {string} text - Message text
 * @param {string} senderId - Sender's unique ID
 * @param {string} senderName - Sender's display name
 * @returns {object} Group message object (not serialized)
 */
function createGroupChatMessage(text, senderId, senderName) {
  return {
    type: MESSAGE_TYPES.GROUP_CHAT,
    senderId: String(senderId),
    senderName: String(senderName),
    text: String(text || ''),
    timestamp: Date.now(),
  };
}

/**
 * Creates a group join announcement
 * @param {string} memberId - Member ID
 * @param {string} memberName - Member name
 * @returns {object} Group system message object
 */
function createGroupJoinMessage(memberId, memberName) {
  return {
    type: MESSAGE_TYPES.GROUP_SYSTEM,
    action: 'member_joined',
    memberId: String(memberId),
    memberName: String(memberName),
    timestamp: Date.now(),
  };
}

/**
 * Creates a group leave announcement
 * @param {string} memberId - Member ID
 * @param {string} memberName - Member name
 * @returns {object} Group system message object
 */
function createGroupLeaveMessage(memberId, memberName) {
  return {
    type: MESSAGE_TYPES.GROUP_SYSTEM,
    action: 'member_left',
    memberId: String(memberId),
    memberName: String(memberName),
    timestamp: Date.now(),
  };
}

/**
 * Creates a group member list update
 * @param {Array} members - Array of member objects
 * @returns {object} Group system message object
 */
function createGroupMemberListUpdate(members) {
  return {
    type: MESSAGE_TYPES.GROUP_SYSTEM,
    action: 'member_list',
    members: members || [],
    timestamp: Date.now(),
  };
}

/**
 * Creates a group host ended message
 * @returns {object} Group system message object
 */
function createGroupEndedMessage() {
  return {
    type: MESSAGE_TYPES.GROUP_SYSTEM,
    action: 'group_ended',
    timestamp: Date.now(),
  };
}


/**
 * Creates a game exit message
 * @param {string} gameType - Game type ('tictactoe', 'rps')
 * @returns {string} Serialized JSON message
 */
function createGameExit(gameType) {
  const type = gameType === 'tictactoe' ? MESSAGE_TYPES.TICTACTOE : MESSAGE_TYPES.RPS;
  const message = createMessage(type, {
    action: 'game_exit',
  });
  return serializeMessage(message);
}

// --- Ludo Messages ---


export {
  MESSAGE_TYPES,
  createMessage,
  serializeMessage,
  parseMessage,
  createChatMessage,
  createTicTacToeMove,
  createTicTacToeState,
  createTicTacToeSymbolSelect,
  createTicTacToeResetRequest,
  createTicTacToeResetResponse,
  createTicTacToeSync,
  createRPSMove,
  createRPSResult,
  createSystemMessage,
  createGameReady,
  createGameReadyAck,
  // Group chat exports
  createGroupChatMessage,
  createGroupJoinMessage,
  createGroupLeaveMessage,
  createGroupMemberListUpdate,
  createGroupEndedMessage,
  createGameExit,
};

