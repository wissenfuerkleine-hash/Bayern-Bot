const express = require('express');
const path = require('path');
const {
  getGuildConfig, setGuildConfig,
  getAllWarnings, getLeaderboard, getEconomyLeaderboard,
  getOpenTickets, getDienstStatsByGuild,
  getRankHierarchy, getRankActions,
} = require('../../database');

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.session.user) return res.redirect('/');
  next();
}

function ADMIN_PERM(permissions) {
  return (BigInt(permissions) & BigInt(0x8)) === BigInt(0x8);
}

router.get('/', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, '../views/servers.html'));
});

router.get('/api/me', requireAuth, (req, res) => {
  res.json(req.session.user);
});

router.get('/api/guilds', requireAuth, (req, res) => {
  const client = req.app.locals.client;
  const userGuilds = req.session.user.guilds;

  const manageable = userGuilds.filter(
    (g) => client.guilds.cache.has(g.id) && (ADMIN_PERM(g.permissions) || g.owner)
  );

  const result = manageable.map((g) => ({
    id: g.id,
    name: g.name,
    icon: g.icon
      ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png`
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(g.name)}&background=5865f2&color=fff`,
    memberCount: client.guilds.cache.get(g.id)?.memberCount || 0,
  }));

  res.json(result);
});

router.get('/api/guild/:id', requireAuth, (req, res) => {
  const client = req.app.locals.client;
  const guild = client.guilds.cache.get(req.params.id);
  if (!guild) return res.status(404).json({ error: 'Guild not found' });

  const hasAccess = req.session.user.guilds.some(
    (g) => g.id === req.params.id && (ADMIN_PERM(g.permissions) || g.owner)
  );
  if (!hasAccess) return res.status(403).json({ error: 'Forbidden' });

  const config = getGuildConfig(req.params.id);
  const channels = guild.channels.cache
    .filter((c) => c.type === 0 || c.type === 4)
    .map((c) => ({ id: c.id, name: c.name, type: c.type }));

  res.json({
    id: guild.id,
    name: guild.name,
    icon: guild.iconURL() || `https://ui-avatars.com/api/?name=${encodeURIComponent(guild.name)}&background=5865f2&color=fff`,
    memberCount: guild.memberCount,
    config,
    channels,
  });
});

router.post('/api/guild/:id/config', requireAuth, express.json(), (req, res) => {
  const client = req.app.locals.client;
  const guild = client.guilds.cache.get(req.params.id);
  if (!guild) return res.status(404).json({ error: 'Guild not found' });

  const hasAccess = req.session.user.guilds.some(
    (g) => g.id === req.params.id && (ADMIN_PERM(g.permissions) || g.owner)
  );
  if (!hasAccess) return res.status(403).json({ error: 'Forbidden' });

  const allowed = ['log_channel', 'welcome_channel', 'welcome_message', 'ticket_category'];
  for (const [key, value] of Object.entries(req.body)) {
    if (allowed.includes(key)) setGuildConfig(req.params.id, key, value || null);
  }

  res.json({ success: true });
});

router.get('/api/guild/:id/stats', requireAuth, (req, res) => {
  const client = req.app.locals.client;
  const guild = client.guilds.cache.get(req.params.id);
  if (!guild) return res.status(404).json({ error: 'Not found' });

  const warnings = getAllWarnings(req.params.id).length;
  const tickets = getOpenTickets(req.params.id).length;
  const xpTop = getLeaderboard(req.params.id, 5);
  const coinTop = getEconomyLeaderboard(req.params.id, 5);
  const dienst = getDienstStatsByGuild(req.params.id);
  const rankActions = getRankActions(req.params.id, 20);
  const rankHierarchy = getRankHierarchy(req.params.id);

  res.json({ warnings, tickets, xpTop, coinTop, dienst, rankActions, rankHierarchy, memberCount: guild.memberCount });
});

router.get('/api/guild/:id/team', requireAuth, (req, res) => {
  const client = req.app.locals.client;
  const guild = client.guilds.cache.get(req.params.id);
  if (!guild) return res.status(404).json({ error: 'Not found' });

  const hasAccess = req.session.user.guilds.some(
    (g) => g.id === req.params.id && (ADMIN_PERM(g.permissions) || g.owner)
  );
  if (!hasAccess) return res.status(403).json({ error: 'Forbidden' });

  const hierarchy = getRankHierarchy(req.params.id);
  const allWarnings = getAllWarnings(req.params.id);
  const rankActions = getRankActions(req.params.id, 50);

  // Build warning count map
  const warnCount = {};
  for (const w of allWarnings) {
    warnCount[w.user_id] = (warnCount[w.user_id] || 0) + 1;
  }

  // Build team members list: all members who have at least one hierarchy role
  const hierarchyRoleIds = new Set(hierarchy.map((r) => r.role_id));
  const members = [...guild.members.cache.values()].filter(
    (m) => !m.user.bot && [...m.roles.cache.keys()].some((rid) => hierarchyRoleIds.has(rid))
  );

  // For each member, find their highest rank
  const teamMembers = members.map((m) => {
    const memberRoleIds = [...m.roles.cache.keys()];
    const currentRank = [...hierarchy].reverse().find((r) => memberRoleIds.includes(r.role_id));
    const warns = allWarnings.filter((w) => w.user_id === m.id);
    return {
      id: m.id,
      tag: m.user.tag,
      username: m.user.username,
      avatar: m.user.avatar
        ? `https://cdn.discordapp.com/avatars/${m.id}/${m.user.avatar}.png`
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(m.user.username)}&background=5865f2&color=fff`,
      rank: currentRank ? currentRank.role_name : '—',
      rankPosition: currentRank ? currentRank.position : 0,
      joinedAt: m.joinedTimestamp,
      warnCount: warns.length,
      warnings: warns.slice(0, 5).map((w) => ({
        reason: w.reason,
        moderator: w.moderator_id,
        timestamp: w.timestamp,
      })),
    };
  }).sort((a, b) => b.rankPosition - a.rankPosition);

  res.json({ hierarchy, teamMembers, rankActions });
});

router.get('/:id', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, '../views/server.html'));
});

module.exports = router;
