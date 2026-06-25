const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { getDienstStatsByGuild } = require('../../database');
const { isPaused, formatDuration } = require('../../dienstCheck');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder().setName('statistik').setDescription('Zeigt die Dienst-Statistiken.'),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    if (!guild) return interaction.editReply('❌ Nur auf einem Server verfügbar.');

    let members = [...guild.members.cache.values()].filter(
      (m) => m.roles.cache.has(config.DIENST_ROLE_ID) && !m.user.bot
    );

    if (guild.members.cache.size <= 1) {
      try {
        await guild.members.fetch();
        members = [...guild.members.cache.values()].filter(
          (m) => m.roles.cache.has(config.DIENST_ROLE_ID) && !m.user.bot
        );
      } catch {
        return interaction.editReply('❌ Mitglieder konnten nicht geladen werden.');
      }
    }

    const stats = getDienstStatsByGuild(guild.id);
    const statsMap = new Map(stats.map((s) => [s.user_id, s]));

    const rows = members.map((member) => {
      const s = statsMap.get(member.id);
      if (!s) return `<@${member.id}> — Prüfungen: 0/0 | Dienstzeit: —`;
      const ms = s.dienst_seit ? Date.now() - new Date(s.dienst_seit).getTime() : 0;
      const rate = s.checks > 0 ? Math.floor((s.active / s.checks) * 100) : 0;
      return `<@${member.id}> — **${s.active}/${s.checks}** Prüfungen (${rate}%) | ${formatDuration(ms)}`;
    });

    rows.sort((a, b) => {
      const aS = statsMap.get(members.find((m) => a.includes(m.id))?.id);
      const bS = statsMap.get(members.find((m) => b.includes(m.id))?.id);
      const aR = aS?.checks > 0 ? aS.active / aS.checks : -1;
      const bR = bS?.checks > 0 ? bS.active / bS.checks : -1;
      return bR - aR;
    });

    const statusText = isPaused() ? '⏸️ Pausiert' : '▶️ Aktiv';
    const chunks = [];
    let cur = [], curLen = 0;
    for (const line of rows) {
      if (curLen + line.length + 1 > 3800) { chunks.push(cur); cur = []; curLen = 0; }
      cur.push(line); curLen += line.length + 1;
    }
    if (cur.length) chunks.push(cur);

    if (!chunks.length) return interaction.editReply('📊 Keine Nutzer mit der Dienst-Rolle gefunden.');

    const firstEmbed = new EmbedBuilder()
      .setTitle('📊 Dienst-Statistiken')
      .setDescription(chunks[0].join('\n'))
      .addFields({ name: 'Status', value: statusText, inline: true })
      .setColor(0x5865f2)
      .setFooter({ text: `${members.length} Nutzer mit Dienst-Rolle` })
      .setTimestamp();

    await interaction.editReply({ embeds: [firstEmbed] });

    for (let i = 1; i < chunks.length; i++) {
      const embed = new EmbedBuilder()
        .setTitle(`📊 Dienst-Statistiken (Seite ${i + 1}/${chunks.length})`)
        .setDescription(chunks[i].join('\n'))
        .setColor(0x5865f2);
      await interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
  },
};
