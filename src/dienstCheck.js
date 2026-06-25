const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
} = require('discord.js');
const config = require('./config');
const { getDienstStatsByGuild, recordDienstCheck } = require('./database');

const pendingChecks = new Map();
let paused = false;

function isPaused() { return paused; }
function setPaused(val) { paused = val; }
function getPendingChecks() { return pendingChecks; }

function formatDuration(ms) {
  if (!ms || ms <= 0) return '—';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

async function checkActivity(client) {
  if (paused) return;

  for (const guild of client.guilds.cache.values()) {
    if (guild.members.cache.size <= 1) {
      try { await guild.members.fetch(); } catch {}
    }

    const members = guild.members.cache.filter(
      (m) => m.roles.cache.has(config.DIENST_ROLE_ID) && !m.user.bot
    );

    for (const member of members.values()) {
      await sendDienstDM(member, guild.id);
    }
  }
}

async function sendDienstDM(member, guildId) {
  const userId = member.id;
  const tag = member.user.tag;
  const timestamp = Date.now();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`aktiv_${userId}_${timestamp}`)
      .setLabel('Ich bin aktiv! ✅')
      .setStyle(ButtonStyle.Success)
  );

  const embed = new EmbedBuilder()
    .setTitle('🔔 Aktivitätsprüfung')
    .setDescription('Bitte bestätige innerhalb von **5 Minuten**, dass du aktiv bist.')
    .setColor(0x5865f2)
    .setTimestamp();

  try {
    await member.send({ embeds: [embed], components: [row] });
  } catch {
    console.log(`[Dienst] Konnte keine DM an ${tag} senden — melde als inaktiv`);
    recordDienstCheck(userId, guildId, tag, false);
    await reportInactive(member, guildId, 'DM konnte nicht zugestellt werden');
    return;
  }

  if (pendingChecks.has(userId)) clearTimeout(pendingChecks.get(userId));

  const timeout = setTimeout(async () => {
    pendingChecks.delete(userId);

    const guild = member.guild || member.client?.guilds.cache.get(guildId);
    const freshMember = guild?.members.cache.get(userId);
    if (!freshMember || !freshMember.roles.cache.has(config.DIENST_ROLE_ID)) {
      console.log(`[Dienst] Timeout ${tag} — Rolle nicht mehr vorhanden, überspringe`);
      return;
    }

    console.log(`[Dienst] Timeout ${tag} — melde als inaktiv`);
    recordDienstCheck(userId, guildId, tag, false);
    await reportInactive(freshMember, guildId, 'Keine Antwort nach 5 Minuten');
  }, config.RESPONSE_TIMEOUT_MS);

  pendingChecks.set(userId, timeout);
}

async function reportInactive(member, guildId, reason) {
  const guild = member.client?.guilds.cache.get(guildId) || member.guild;
  if (!guild) return;

  const channel = guild.channels.cache.get(config.ADMIN_CHANNEL_ID);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setTitle('⚠️ Inaktiver Nutzer gemeldet')
    .addFields(
      { name: 'Wer', value: `<@${member.id}>`, inline: true },
      { name: 'Warum', value: reason, inline: true },
      { name: 'Wann', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
    )
    .setColor(0xed4245)
    .setTimestamp();

  try {
    await channel.send({ content: `<@${config.PING_USER_ID}>`, embeds: [embed] });
  } catch (err) {
    console.error('[Dienst] Fehler beim Senden in Admin-Kanal:', err);
  }
}

async function handleDienstButton(interaction) {
  if (!interaction.customId.startsWith('aktiv_')) return false;

  const parts = interaction.customId.split('_');
  const userId = parts[1];
  const timestamp = parseInt(parts[2]);

  if (interaction.user.id !== userId) {
    await interaction.reply({ content: '❌ Dieser Button ist nicht für dich.', flags: MessageFlags.Ephemeral });
    return true;
  }

  const elapsed = Date.now() - timestamp;
  if (elapsed > config.RESPONSE_TIMEOUT_MS) {
    await interaction.reply({ content: '⌛ Diese Prüfung ist bereits abgelaufen.', flags: MessageFlags.Ephemeral });
    return true;
  }

  if (pendingChecks.has(userId)) {
    clearTimeout(pendingChecks.get(userId));
    pendingChecks.delete(userId);
  }

  const guildId = interaction.guildId || [...interaction.client.guilds.cache.keys()][0];
  recordDienstCheck(userId, guildId, interaction.user.tag, true);
  console.log(`[Dienst] ${interaction.user.tag} bestätigt: aktiv ✅`);

  await interaction.update({
    content: '✅ Danke! Du wurdest als **aktiv** markiert.',
    embeds: [],
    components: [],
  });
  return true;
}

module.exports = { isPaused, setPaused, getPendingChecks, checkActivity, handleDienstButton, formatDuration };
