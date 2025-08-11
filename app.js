// app.js
// Simple board game play tracker. Maintains in‑memory session state and
// persists completed sessions to localStorage. Computes aggregate statistics
// per player and per game. This script intentionally avoids any external
// dependencies or frameworks so that it runs in a single HTML page.

/* Helper functions for sessions */

/**
 * Load all previously saved sessions from localStorage.
 * @returns {Array<Object>} array of session objects
 */
function loadSessions() {
  try {
    return JSON.parse(localStorage.getItem('sessions')) || [];
  } catch (e) {
    return [];
  }
}

/**
 * Save a new session to localStorage. Existing sessions are preserved.
 * @param {Object} session the session object to add
 */
function saveSession(session) {
  const sessions = loadSessions();
  sessions.push(session);
  localStorage.setItem('sessions', JSON.stringify(sessions));
}

/**
 * Update the list of recent sessions shown on the home screen.
 */
function updateRecentSessions() {
  const list = document.getElementById('recent-sessions-list');
  list.innerHTML = '';
  const sessions = loadSessions().slice(-5).reverse();
  sessions.forEach((sess) => {
    const li = document.createElement('li');
    const date = new Date(sess.started).toLocaleString();
    li.textContent = `${sess.game} — ${date}`;
    list.appendChild(li);
  });
}

// Global variable storing the currently active session. When null there is
// no ongoing session.
let currentSession = null;

/**
 * Display the session screen and render all player controls and their
 * current per-session results. Called whenever a new session starts or
 * whenever per-player scores change.
 */
function renderSessionScreen() {
  // Hide other screens
  document.getElementById('home-screen').style.display = 'none';
  document.getElementById('stats-screen').style.display = 'none';
  const sessionDiv = document.getElementById('session-screen');
  sessionDiv.style.display = 'block';

  // Update header
  const title = document.getElementById('session-title');
  title.textContent = `${currentSession.game} session`;

  // Render each player row
  const list = document.getElementById('session-player-list');
  list.innerHTML = '';
  currentSession.players.forEach((player) => {
    const li = document.createElement('li');
    // Player name
    const nameSpan = document.createElement('span');
    nameSpan.textContent = player.name;
    li.appendChild(nameSpan);
    // Win button
    const winBtn = document.createElement('button');
    winBtn.textContent = 'Win';
    winBtn.addEventListener('click', () => {
      player.wins++;
      renderSessionScreen();
    });
    li.appendChild(winBtn);
    // Loss button
    const lossBtn = document.createElement('button');
    lossBtn.textContent = 'Loss';
    lossBtn.addEventListener('click', () => {
      player.losses++;
      renderSessionScreen();
    });
    li.appendChild(lossBtn);
    // Draw button
    const drawBtn = document.createElement('button');
    drawBtn.textContent = 'Draw';
    drawBtn.addEventListener('click', () => {
      player.draws++;
      renderSessionScreen();
    });
    li.appendChild(drawBtn);
    // Current per-session stats
    const statsSpan = document.createElement('span');
    statsSpan.style.marginLeft = '0.5em';
    statsSpan.textContent = `W ${player.wins} — L ${player.losses} — D ${player.draws}`;
    li.appendChild(statsSpan);
    list.appendChild(li);
  });
}

/**
 * Switch back to the home screen, hide other screens and update recent
 * sessions list. Also clears the current session reference.
 */
function showHomeScreen() {
  document.getElementById('session-screen').style.display = 'none';
  document.getElementById('stats-screen').style.display = 'none';
  document.getElementById('home-screen').style.display = 'block';
  updateRecentSessions();
  currentSession = null;
}

/**
 * Display the stats screen and compute aggregate statistics across all
 * saved sessions. Statistics are recalculated every time this function
 * runs to reflect any new sessions added.
 */
function showStatsScreen() {
  document.getElementById('home-screen').style.display = 'none';
  document.getElementById('session-screen').style.display = 'none';
  document.getElementById('stats-screen').style.display = 'block';
  renderStatistics();
}

/**
 * Compute and render global and per-game statistics tables.
 */
function renderStatistics() {
  const sessions = loadSessions();
  // Aggregate all-time stats per player across all games
  const totals = {};
  sessions.forEach((sess) => {
    sess.players.forEach((p) => {
      if (!totals[p.name]) {
        totals[p.name] = { wins: 0, losses: 0, draws: 0 };
      }
      totals[p.name].wins += p.wins;
      totals[p.name].losses += p.losses;
      totals[p.name].draws += p.draws;
    });
  });
  const tbody = document.querySelector('#global-stats-table tbody');
  tbody.innerHTML = '';
  Object.keys(totals).forEach((name) => {
    const tr = document.createElement('tr');
    const stat = totals[name];
    tr.innerHTML = `<td>${name}</td><td>${stat.wins}</td><td>${stat.losses}</td><td>${stat.draws}</td>`;
    tbody.appendChild(tr);
  });
  // Aggregate stats per game
  const games = {};
  sessions.forEach((sess) => {
    if (!games[sess.game]) games[sess.game] = {};
    sess.players.forEach((p) => {
      if (!games[sess.game][p.name]) {
        games[sess.game][p.name] = { wins: 0, losses: 0, draws: 0 };
      }
      games[sess.game][p.name].wins += p.wins;
      games[sess.game][p.name].losses += p.losses;
      games[sess.game][p.name].draws += p.draws;
    });
  });
  const gameContainer = document.getElementById('game-stats-container');
  gameContainer.innerHTML = '';
  Object.keys(games).forEach((game) => {
    const h3 = document.createElement('h3');
    h3.textContent = game;
    const table = document.createElement('table');
    const thead = document.createElement('thead');
    thead.innerHTML =
      '<tr><th>Player</th><th>Wins</th><th>Losses</th><th>Draws</th></tr>';
    table.appendChild(thead);
    const tbody2 = document.createElement('tbody');
    Object.keys(games[game]).forEach((name) => {
      const stat = games[game][name];
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${name}</td><td>${stat.wins}</td><td>${stat.losses}</td><td>${stat.draws}</td>`;
      tbody2.appendChild(tr);
    });
    table.appendChild(tbody2);
    gameContainer.appendChild(h3);
    gameContainer.appendChild(table);
  });
}

// Attach event handlers to buttons
document.getElementById('start-session-btn').addEventListener('click', () => {
  const gameNameInput = document.getElementById('game-name-input');
  const playersInput = document.getElementById('players-input');
  const gameName = gameNameInput.value.trim() || 'Untitled';
  const playersRaw = playersInput.value.split(',');
  const players = playersRaw
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((name) => ({ name, wins: 0, losses: 0, draws: 0 }));
  if (players.length === 0) {
    alert('Please enter at least one player.');
    return;
  }
  // Initialise a new session
  currentSession = {
    game: gameName,
    players: players,
    started: Date.now(),
    ended: null,
    winners: [],
  };
  // Clear inputs for next time
  gameNameInput.value = '';
  playersInput.value = '';
  renderSessionScreen();
});

document.getElementById('end-session-btn').addEventListener('click', () => {
  if (!currentSession) return;
  // Compute winner(s) as the player(s) with the maximum wins
  const maxWins = Math.max(
    ...currentSession.players.map((p) => p.wins)
  );
  currentSession.winners = currentSession.players
    .filter((p) => p.wins === maxWins)
    .map((p) => p.name);
  currentSession.ended = Date.now();
  // Persist session
  saveSession(currentSession);
  alert(`Winner(s): ${currentSession.winners.join(', ')}`);
  showHomeScreen();
});

document.getElementById('back-to-home-btn').addEventListener('click', showHomeScreen);
document.getElementById('show-stats-btn').addEventListener('click', showStatsScreen);
document.getElementById('back-from-stats-btn').addEventListener('click', showHomeScreen);

// Initial population of recent sessions when the page loads
updateRecentSessions();