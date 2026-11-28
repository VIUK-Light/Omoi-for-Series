// Online mode frontend for Omoi for Us
// Connects to Cloudflare Worker via WebSocket

const API_BASE = location.origin;
let ws = null;
let roomId = null;
let playerId = null;
let playerName = null;
let gameState = null;
let currentQuestion = null;

// DOM elements
const lobby = document.getElementById('lobby');
const gameArea = document.getElementById('game');
const roomInfo = document.getElementById('room-info');
const playersList = document.getElementById('players-list');
const gameDiv = document.getElementById('game-area');

// Create room
document.getElementById('create-room').addEventListener('click', async () => {
  const res = await fetch(`${API_BASE}/api/room/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ series: 'us' }),
  });
  const data = await res.json();
  roomId = data.roomId;
  // Show room code
  lobby.innerHTML = `
    <h2>ルームコード</h2>
    <div class="online-code">${roomId}</div>
    <p>友達にこのコードを共有してください</p>
    <input id="host-name" placeholder="あなたの名前" style="width: 100%; padding: 8px;">
    <button id="host-join" class="us-primary" style="width: 100%; margin-top: 8px;">参加する</button>
  `;
  document.getElementById('host-join').addEventListener('click', () => {
    const name = document.getElementById('host-name').value.trim();
    if (name) joinRoom(roomId, name);
  });
});

// Join room
document.getElementById('join-room').addEventListener('click', () => {
  const code = document.getElementById('room-code').value.trim().toUpperCase();
  const name = document.getElementById('player-name').value.trim();
  if (code && name) joinRoom(code, name);
});

async function joinRoom(code, name) {
  const res = await fetch(`${API_BASE}/api/room/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomId: code, name }),
  });
  if (!res.ok) {
    const err = await res.json();
    alert(err.error || '参加に失敗しました');
    return;
  }
  const data = await res.json();
  roomId = code;
  playerId = data.playerId;
  playerName = data.name;

  // Connect WebSocket
  connectWebSocket(roomId, playerId);

  // Show game area
  lobby.style.display = 'none';
  gameArea.style.display = 'block';
  roomInfo.innerHTML = `<p>ルーム: ${roomId} / あなた: ${playerName}</p>`;
}

function connectWebSocket(roomId, playerId) {
  const wsUrl = `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws/${roomId}`;
  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'auth', playerId }));
  };

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    handleMessage(msg);
  };

  ws.onclose = () => {
    console.log('WebSocket closed');
  };

  ws.onerror = (err) => {
    console.error('WebSocket error:', err);
  };
}

function handleMessage(msg) {
  switch (msg.type) {
    case 'auth_ok':
      console.log('Authenticated as', msg.playerId);
      break;

    case 'player_joined':
      updatePlayers(msg);
      break;

    case 'player_online':
    case 'player_offline':
      break;

    case 'game_started':
      gameState = msg.game;
      renderGame();
      break;

    case 'player_answered':
      // Main player has answered (answer is hidden)
      showWaitingForGuesses();
      break;

    case 'guess_submitted':
      showGuessProgress();
      break;

    case 'all_guessed':
      // All predictions in; auto-reveal or wait for someone to trigger
      break;

    case 'revealed':
      showRevealed(msg.answer);
      break;

    case 'turn_advanced':
      gameState = msg.game;
      renderGame();
      break;

    case 'passed':
      gameState = msg.game;
      renderGame();
      break;

    case 'game_over':
      gameState = msg.game;
      showResults();
      break;

    case 'condition_toggled':
      if (gameState) gameState.conditionOpen = msg.conditionOpen;
      renderCondition();
      break;
  }
}

function updatePlayers(msg) {
  // Fetch full player list
  fetch(`${API_BASE}/api/room/state?roomId=${roomId}`)
    .then(r => r.json())
    .then(data => {
      playersList.innerHTML = '<ul class="online-players">' +
        data.players.map(p => `<li>${p.name} ${p.id === playerId ? '(あなた)' : ''}</li>`).join('') +
        '</ul>';
    });
}

function renderGame() {
  if (!gameState) return;

  if (gameState.screen === 'choose') {
    // Load question if needed
    if (!gameState.questionId) {
      // Pick a question (client-side for now, should be server-side in production)
      fetchQuestion().then(q => {
        currentQuestion = q;
        gameState.questionId = q.id;
        renderChooseScreen();
      });
    } else {
      renderChooseScreen();
    }
  } else if (gameState.screen === 'guess') {
    renderGuessScreen();
  } else if (gameState.screen === 'score') {
    renderScoreScreen();
  } else if (gameState.screen === 'results') {
    showResults();
  }
}

async function fetchQuestion() {
  // Fetch from shared questions (client-side for now)
  const res = await fetch('../shared/questions/us.json');
  const data = await res.json();
  const family = data.questions.filter(q => q.audience === 'family');
  return family[Math.floor(Math.random() * family.length)];
}

function renderChooseScreen() {
  if (!currentQuestion) return;
  const isMain = isMainPlayer();
  gameDiv.innerHTML = `
    <p class="us-progress">${Math.floor(gameState.turnIndex / gameState.players.length) + 1} / ${gameState.rounds} 周目</p>
    <h2>${currentQuestion.prompt}</h2>
    ${isMain ? `
      <div class="us-options">
        ${currentQuestion.options.map((opt, i) => `
          <button class="us-option" data-choice="${i + 1}" onclick="submitAnswer('${i + 1}')">
            <span class="us-choice-number">${i + 1}</span>
            <span class="us-option-text">${opt.text}</span>
          </button>
        `).join('')}
      </div>
    ` : '<p>主役が答えています...</p>'}
    <button onclick="passQuestion()" class="us-text-button">この問いをパス</button>
  `;
}

function submitAnswer(choice) {
  ws.send(JSON.stringify({ type: 'answer', choice }));
}

function renderGuessScreen() {
  const isMain = isMainPlayer();
  gameDiv.innerHTML = `
    <p class="us-progress">${Math.floor(gameState.turnIndex / gameState.players.length) + 1} / ${gameState.rounds} 周目</p>
    <h2>${currentQuestion?.prompt || ''}</h2>
    ${isMain ? '<p>答えは決まりました。みんなの予想を待ちます...</p>' : `
      <p>答えと理由を予想してください</p>
      <div>
        ${currentQuestion?.options.map((opt, i) => `
          <label><input type="radio" name="guess" value="${i + 1}"> ${opt.text}</label>
        `).join('<br>')}
      </div>
      <textarea id="reason-input" placeholder="なぜそう思う？" rows="3" style="width: 100%; margin-top: 8px;"></textarea>
      <button onclick="submitGuess()" class="us-primary" style="width: 100%; margin-top: 8px;">予想を送る</button>
    `}
    <button onclick="triggerReveal()" class="us-text-button">答えを公開</button>
  `;
}

function submitGuess() {
  const choice = document.querySelector('input[name="guess"]:checked')?.value;
  const reason = document.getElementById('reason-input')?.value || '';
  if (!choice) { alert('予想を選んでください'); return; }
  ws.send(JSON.stringify({ type: 'guess', choice, reason }));
}

function triggerReveal() {
  ws.send(JSON.stringify({ type: 'reveal' }));
}

function showRevealed(answer) {
  const answerText = currentQuestion?.options[parseInt(answer) - 1]?.text || answer;
  gameDiv.innerHTML = `
    <p class="us-progress">${Math.floor(gameState.turnIndex / gameState.players.length) + 1} / ${gameState.rounds} 周目</p>
    <h2>${currentQuestion?.prompt || ''}</h2>
    <div class="online-revealed">
      <strong>主役の答え: ${answer} ${answerText}</strong>
    </div>
    <h3>みんなの予想</h3>
    ${Object.entries(gameState.guesses || {}).map(([pid, g]) => `
      <div class="online-guess">
        <strong>${getPlayerName(pid)}</strong>: ${g.choice} ${currentQuestion?.options[parseInt(g.choice) - 1]?.text || g.choice}
        <div class="reason">${g.reason || '（理由なし）'}</div>
      </div>
    `).join('')}
    <button onclick="advanceTurn()" class="us-primary" style="width: 100%; margin-top: 16px;">次の人へ</button>
    <button onclick="toggleCondition()" class="us-text-button">この条件ならどう？（おまけ）</button>
    <button onclick="passQuestion()" class="us-text-button">この問いをパス</button>
  `;
}

function advanceTurn() {
  ws.send(JSON.stringify({ type: 'advance' }));
}

function toggleCondition() {
  ws.send(JSON.stringify({ type: 'toggle_condition' }));
}

function passQuestion() {
  ws.send(JSON.stringify({ type: 'pass' }));
}

function showWaitingForGuesses() {
  // Update UI to show that main player has answered
  const status = document.querySelector('.guess-status');
  if (status) status.textContent = '主役が答えました。予想を送ってください。';
}

function showGuessProgress() {
  // Update guess count
}

function renderCondition() {
  // Toggle condition display
}

function showResults() {
  gameDiv.innerHTML = `
    <h2>今回の結果</h2>
    <p>${gameState.rounds}周、全${gameState.completedTurns.length}問を遊びました。</p>
    <button onclick="location.reload()" class="us-primary">もう一度</button>
  `;
}

function isMainPlayer() {
  if (!gameState || !playerId) return false;
  const mainIdx = gameState.turnIndex % gameState.players.length;
  return gameState.players[mainIdx]?.id === playerId;
}

function getPlayerName(pid) {
  return gameState?.players?.find(p => p.id === pid)?.name || pid;
}
