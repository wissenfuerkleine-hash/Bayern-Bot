const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'data.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS guild_config (
    guild_id TEXT PRIMARY KEY,
    log_channel TEXT,
    welcome_channel TEXT,
    welcome_message TEXT DEFAULT 'Willkommen {user} auf {server}! Du bist Mitglied #{count}.',
    ticket_category TEXT,
    ticket_log_channel TEXT,
    rank_log_channel TEXT
  );

  CREATE TABLE IF NOT EXISTS rank_hierarchy (
    guild_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    role_id TEXT NOT NULL,
    role_name TEXT NOT NULL,
    PRIMARY KEY (guild_id, position)
  );

  CREATE TABLE IF NOT EXISTS rank_actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_tag TEXT NOT NULL,
    moderator_id TEXT NOT NULL,
    moderator_tag TEXT NOT NULL,
    action TEXT NOT NULL,
    old_rank TEXT,
    new_rank TEXT NOT NULL,
    reason TEXT,
    timestamp INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS warnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    moderator_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    timestamp INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_levels (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    xp INTEGER DEFAULT 0,
    level INTEGER DEFAULT 0,
    last_xp INTEGER DEFAULT 0,
    PRIMARY KEY (guild_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS user_economy (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    coins INTEGER DEFAULT 0,
    last_daily INTEGER DEFAULT 0,
    last_work INTEGER DEFAULT 0,
    PRIMARY KEY (guild_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS tickets (
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT DEFAULT 'open',
    created_at INTEGER NOT NULL,
    PRIMARY KEY (guild_id, channel_id)
  );

  CREATE TABLE IF NOT EXISTS dienst_stats (
    user_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    tag TEXT NOT NULL,
    checks INTEGER DEFAULT 0,
    active INTEGER DEFAULT 0,
    dienst_seit TEXT,
    PRIMARY KEY (user_id, guild_id)
  );
`);

// ── Guild Config ──────────────────────────────────────────────────────────────

const getGuildConfig = (guildId) => {
  let row = db.prepare('SELECT * FROM guild_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT OR IGNORE INTO guild_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM guild_config WHERE guild_id = ?').get(guildId);
  }
  return row;
};

const setGuildConfig = (guildId, key, value) => {
  getGuildConfig(guildId);
  db.prepare(`UPDATE guild_config SET ${key} = ? WHERE guild_id = ?`).run(value, guildId);
};

// ── Warnings ──────────────────────────────────────────────────────────────────

const addWarning = (guildId, userId, modId, reason) => {
  return db.prepare(
    'INSERT INTO warnings (guild_id, user_id, moderator_id, reason, timestamp) VALUES (?, ?, ?, ?, ?)'
  ).run(guildId, userId, modId, reason, Date.now());
};

const getWarnings = (guildId, userId) => {
  return db.prepare(
    'SELECT * FROM warnings WHERE guild_id = ? AND user_id = ? ORDER BY timestamp DESC'
  ).all(guildId, userId);
};

const clearWarnings = (guildId, userId) => {
  return db.prepare('DELETE FROM warnings WHERE guild_id = ? AND user_id = ?').run(guildId, userId);
};

const getAllWarnings = (guildId) => {
  return db.prepare('SELECT * FROM warnings WHERE guild_id = ? ORDER BY timestamp DESC').all(guildId);
};

// ── Leveling ──────────────────────────────────────────────────────────────────

const xpForLevel = (level) => 5 * level * level + 50 * level + 100;

const getLevel = (guildId, userId) => {
  let row = db.prepare('SELECT * FROM user_levels WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
  if (!row) {
    db.prepare('INSERT OR IGNORE INTO user_levels (guild_id, user_id) VALUES (?, ?)').run(guildId, userId);
    row = { guild_id: guildId, user_id: userId, xp: 0, level: 0, last_xp: 0 };
  }
  return row;
};

const addXP = (guildId, userId, amount) => {
  const row = getLevel(guildId, userId);
  const now = Date.now();
  if (now - row.last_xp < 60000) return { leveledUp: false };

  const newXP = row.xp + amount;
  let newLevel = row.level;
  let leveledUp = false;

  while (newXP >= xpForLevel(newLevel)) {
    newLevel++;
    leveledUp = true;
  }

  db.prepare('UPDATE user_levels SET xp = ?, level = ?, last_xp = ? WHERE guild_id = ? AND user_id = ?')
    .run(newXP, newLevel, now, guildId, userId);

  return { leveledUp, newLevel, newXP };
};

const getLeaderboard = (guildId, limit = 10) => {
  return db.prepare('SELECT * FROM user_levels WHERE guild_id = ? ORDER BY xp DESC LIMIT ?').all(guildId, limit);
};

const getLevelRank = (guildId, userId) => {
  const all = db.prepare('SELECT user_id FROM user_levels WHERE guild_id = ? ORDER BY xp DESC').all(guildId);
  const idx = all.findIndex((r) => r.user_id === userId);
  return idx === -1 ? all.length + 1 : idx + 1;
};

// ── Economy ───────────────────────────────────────────────────────────────────

const getEconomy = (guildId, userId) => {
  let row = db.prepare('SELECT * FROM user_economy WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
  if (!row) {
    db.prepare('INSERT OR IGNORE INTO user_economy (guild_id, user_id) VALUES (?, ?)').run(guildId, userId);
    row = { guild_id: guildId, user_id: userId, coins: 0, last_daily: 0, last_work: 0 };
  }
  return row;
};

const addCoins = (guildId, userId, amount) => {
  getEconomy(guildId, userId);
  db.prepare('UPDATE user_economy SET coins = MAX(0, coins + ?) WHERE guild_id = ? AND user_id = ?')
    .run(amount, guildId, userId);
};

const setLastDaily = (guildId, userId) => {
  getEconomy(guildId, userId);
  db.prepare('UPDATE user_economy SET last_daily = ? WHERE guild_id = ? AND user_id = ?').run(Date.now(), guildId, userId);
};

const setLastWork = (guildId, userId) => {
  getEconomy(guildId, userId);
  db.prepare('UPDATE user_economy SET last_work = ? WHERE guild_id = ? AND user_id = ?').run(Date.now(), guildId, userId);
};

const getEconomyLeaderboard = (guildId, limit = 10) => {
  return db.prepare('SELECT * FROM user_economy WHERE guild_id = ? ORDER BY coins DESC LIMIT ?').all(guildId, limit);
};

// ── Tickets ───────────────────────────────────────────────────────────────────

const createTicket = (guildId, channelId, userId) => {
  db.prepare('INSERT OR IGNORE INTO tickets (guild_id, channel_id, user_id, created_at) VALUES (?, ?, ?, ?)')
    .run(guildId, channelId, userId, Date.now());
};

const getTicket = (guildId, channelId) => {
  return db.prepare('SELECT * FROM tickets WHERE guild_id = ? AND channel_id = ?').get(guildId, channelId);
};

const closeTicketDB = (guildId, channelId) => {
  db.prepare("UPDATE tickets SET status = 'closed' WHERE guild_id = ? AND channel_id = ?").run(guildId, channelId);
};

const getOpenTickets = (guildId) => {
  return db.prepare("SELECT * FROM tickets WHERE guild_id = ? AND status = 'open'").all(guildId);
};

// ── Dienst Stats ──────────────────────────────────────────────────────────────

const getDienstStatsByGuild = (guildId) => {
  return db.prepare('SELECT * FROM dienst_stats WHERE guild_id = ?').all(guildId);
};

const recordDienstCheck = (userId, guildId, tag, wasActive) => {
  const existing = db.prepare('SELECT * FROM dienst_stats WHERE user_id = ? AND guild_id = ?').get(userId, guildId);
  if (existing) {
    db.prepare('UPDATE dienst_stats SET checks = checks + 1, active = active + ?, tag = ? WHERE user_id = ? AND guild_id = ?')
      .run(wasActive ? 1 : 0, tag, userId, guildId);
  } else {
    db.prepare('INSERT INTO dienst_stats (user_id, guild_id, tag, checks, active, dienst_seit) VALUES (?, ?, ?, 1, ?, ?)')
      .run(userId, guildId, tag, wasActive ? 1 : 0, new Date().toISOString());
  }
};

// ── Rang-Hierarchie ───────────────────────────────────────────────────────────

const getRankHierarchy = (guildId) => {
  return db.prepare('SELECT * FROM rank_hierarchy WHERE guild_id = ? ORDER BY position ASC').all(guildId);
};

const addRankToHierarchy = (guildId, position, roleId, roleName) => {
  db.prepare('INSERT OR REPLACE INTO rank_hierarchy (guild_id, position, role_id, role_name) VALUES (?, ?, ?, ?)')
    .run(guildId, position, roleId, roleName);
};

const removeRankFromHierarchy = (guildId, roleId) => {
  db.prepare('DELETE FROM rank_hierarchy WHERE guild_id = ? AND role_id = ?').run(guildId, roleId);
};

const getRankByRole = (guildId, roleId) => {
  return db.prepare('SELECT * FROM rank_hierarchy WHERE guild_id = ? AND role_id = ?').get(guildId, roleId);
};

const logRankAction = (guildId, userId, userTag, modId, modTag, action, oldRank, newRank, reason) => {
  db.prepare(`INSERT INTO rank_actions
    (guild_id, user_id, user_tag, moderator_id, moderator_tag, action, old_rank, new_rank, reason, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(guildId, userId, userTag, modId, modTag, action, oldRank || null, newRank, reason || null, Date.now());
};

const getRankActions = (guildId, limit = 50) => {
  return db.prepare('SELECT * FROM rank_actions WHERE guild_id = ? ORDER BY timestamp DESC LIMIT ?').all(guildId, limit);
};

module.exports = {
  db,
  xpForLevel,
  getGuildConfig, setGuildConfig,
  addWarning, getWarnings, clearWarnings, getAllWarnings,
  getLevel, addXP, getLeaderboard, getLevelRank,
  getEconomy, addCoins, setLastDaily, setLastWork, getEconomyLeaderboard,
  createTicket, getTicket, closeTicketDB, getOpenTickets,
  getDienstStatsByGuild, recordDienstCheck,
  getRankHierarchy, addRankToHierarchy, removeRankFromHierarchy, getRankByRole,
  logRankAction, getRankActions,
};
