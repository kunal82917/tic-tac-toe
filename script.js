
'use strict';

/* ── Constants ─────────────────────────────────────────── */
const WIN_COMBOS = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6],
];
const PLAYER_X = 'X';
const PLAYER_O = 'O';

/* ── State ─────────────────────────────────────────────── */
const state = {
  board:         Array(9).fill(null),
  currentPlayer: PLAYER_X,
  gameMode:      'pvp',
  difficulty:    'hard',
  scores:        { X: 0, O: 0, draws: 0 },
  gameOver:      false,
  aiThinking:    false,
};

/* ── DOM ───────────────────────────────────────────────── */
const cells        = Array.from(document.querySelectorAll('.cell'));
const turnText     = document.getElementById('turn-text');
const scoreX       = document.getElementById('score-x');
const scoreO       = document.getElementById('score-o');
const scoreDraws   = document.getElementById('score-draws');
const resultBar    = document.getElementById('result-bar');
const resultText   = document.getElementById('result-text');
const btnPvp       = document.getElementById('btn-pvp');
const btnPvc       = document.getElementById('btn-pvc');
const diffPanel    = document.getElementById('difficulty-panel');
const diffBtns     = document.querySelectorAll('.diff-btn');
const btnNewGame   = document.getElementById('btn-new-game');
const btnReset     = document.getElementById('btn-reset-scores');
const btnPlayAgain = document.getElementById('result-play-again');

/* ── Game Logic ────────────────────────────────────────── */
function checkWinner(board) {
  for (const combo of WIN_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], combo };
    }
  }
  return null;
}

function checkDraw(board) {
  return board.every(cell => cell !== null);
}

function getEmptyCells(board) {
  return board.reduce((acc, val, i) => (val === null ? [...acc, i] : acc), []);
}

/* ── AI ────────────────────────────────────────────────── */
function aiEasy(board) {
  const empty = getEmptyCells(board);
  return empty[Math.floor(Math.random() * empty.length)];
}

function findImmediateMove(board, player) {
  for (const combo of WIN_COMBOS) {
    const [a, b, c] = combo;
    const vals = [board[a], board[b], board[c]];
    if (vals.filter(v => v === player).length === 2 && vals.includes(null)) {
      return [a, b, c][vals.indexOf(null)];
    }
  }
  return -1;
}

function aiMedium(board) {
  const win   = findImmediateMove(board, PLAYER_O);
  if (win  !== -1) return win;
  const block = findImmediateMove(board, PLAYER_X);
  if (block !== -1) return block;
  return aiEasy(board);
}

function minimax(board, depth, isMax, alpha, beta) {
  const result = checkWinner(board);
  if (result) return result.winner === PLAYER_O ? 10 - depth : depth - 10;
  if (checkDraw(board)) return 0;

  const empty = getEmptyCells(board);
  if (isMax) {
    let best = -Infinity;
    for (const i of empty) {
      board[i] = PLAYER_O;
      best = Math.max(best, minimax(board, depth + 1, false, alpha, beta));
      board[i] = null;
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const i of empty) {
      board[i] = PLAYER_X;
      best = Math.min(best, minimax(board, depth + 1, true, alpha, beta));
      board[i] = null;
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function aiHard(board) {
  let bestScore = -Infinity, bestMove = -1;
  for (const i of getEmptyCells(board)) {
    board[i] = PLAYER_O;
    const score = minimax(board, 0, false, -Infinity, Infinity);
    board[i] = null;
    if (score > bestScore) { bestScore = score; bestMove = i; }
  }
  return bestMove;
}

function getAiMove(board) {
  if (state.difficulty === 'easy')   return aiEasy(board);
  if (state.difficulty === 'medium') return aiMedium(board);
  return aiHard(board);
}

/* ── Render ────────────────────────────────────────────── */
function renderTurn() {
  if (state.gameOver) return;
  const isAi = state.gameMode === 'pvc' && state.currentPlayer === PLAYER_O;
  turnText.textContent = isAi ? 'AI is thinking…' : `${state.currentPlayer}'s turn`;
}

function renderScores() {
  scoreX.textContent     = state.scores.X;
  scoreO.textContent     = state.scores.O;
  scoreDraws.textContent = state.scores.draws;
}

function placeMove(index, player) {
  state.board[index] = player;
  const cell = cells[index];
  cell.textContent = player;
  cell.classList.add(player === PLAYER_X ? 'cell-x' : 'cell-o');
  cell.setAttribute('aria-label', `Cell ${index + 1}, ${player}`);
  cell.disabled = true;
}

function afterMove() {
  const result = checkWinner(state.board);
  if (result) { handleWin(result); return; }
  if (checkDraw(state.board)) { handleDraw(); return; }

  state.currentPlayer = state.currentPlayer === PLAYER_X ? PLAYER_O : PLAYER_X;
  renderTurn();

  if (state.gameMode === 'pvc' && state.currentPlayer === PLAYER_O) {
    state.aiThinking = true;
    setTimeout(() => {
      if (state.gameOver) return;
      const move = getAiMove([...state.board]);
      if (move !== -1) placeMove(move, PLAYER_O);
      state.aiThinking = false;
      afterMove();
    }, state.difficulty === 'hard' ? 380 : 250);
  }
}

function handleWin({ winner, combo }) {
  state.gameOver = true;
  state.scores[winner]++;
  renderScores();
  combo.forEach(i => cells[i].classList.add('win-cell'));

  const isAiWin = state.gameMode === 'pvc' && winner === PLAYER_O;
  const label = isAiWin ? 'AI wins!' : `${winner} wins!`;
  showResult(label);
}

function handleDraw() {
  state.gameOver = true;
  state.scores.draws++;
  renderScores();
  showResult("It's a draw!");
}

function showResult(msg) {
  turnText.textContent   = '';
  resultText.textContent = msg;
  resultBar.classList.remove('hidden');
}

function newGame() {
  state.board         = Array(9).fill(null);
  state.currentPlayer = PLAYER_X;
  state.gameOver      = false;
  state.aiThinking    = false;

  cells.forEach((cell, i) => {
    cell.textContent = '';
    cell.className   = 'cell';
    cell.disabled    = false;
    cell.setAttribute('aria-label', `Cell ${i + 1}`);
  });

  resultBar.classList.add('hidden');
  renderTurn();
}

function resetAll() {
  state.scores = { X: 0, O: 0, draws: 0 };
  renderScores();
  newGame();
}

/* ── Events ────────────────────────────────────────────── */
cells.forEach(cell => {
  cell.addEventListener('click', () => {
    const index = parseInt(cell.dataset.index);
    if (state.gameOver || state.aiThinking) return;
    if (state.board[index] !== null) return;
    if (state.gameMode === 'pvc' && state.currentPlayer === PLAYER_O) return;
    placeMove(index, state.currentPlayer);
    afterMove();
  });
});

btnPvp.addEventListener('click', () => {
  if (state.gameMode === 'pvp') return;
  state.gameMode = 'pvp';
  btnPvp.classList.add('active');
  btnPvc.classList.remove('active');
  diffPanel.classList.add('hidden');
  newGame();
});

btnPvc.addEventListener('click', () => {
  if (state.gameMode === 'pvc') return;
  state.gameMode = 'pvc';
  btnPvc.classList.add('active');
  btnPvp.classList.remove('active');
  diffPanel.classList.remove('hidden');
  newGame();
});

diffBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    diffBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    state.difficulty = btn.id.replace('diff-', '');
    newGame();
  });
});

btnNewGame.addEventListener('click', newGame);
btnReset.addEventListener('click', resetAll);
btnPlayAgain.addEventListener('click', newGame);

/* ── Init ──────────────────────────────────────────────── */
renderScores();
renderTurn();
