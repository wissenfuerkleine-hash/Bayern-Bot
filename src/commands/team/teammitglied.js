const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { getRankHierarchy, getRankActions } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('teammitglied')
    .setDescription('Zeigt die Rang-Historie und Infos eines Mitglieds.')
    .addUserOption((o) => o.setName('nutzer').setDescription('Mitglied').setRequired(true)),

  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    if (!target) return interaction.reply({ content: '❌ Nutzer nicht gefunden.', flags: MessageFlags.Ephemeral });

    const hierarchy = getRankHierarchy(interaction.guild.id);
    const memberRoleIds = target.roles.cache.map((r) => r.id);
    const currentRank = hierarchy.slice().reverse().find((r) => memberRoleIds.includes(r.role_id));

    const allActions = getRankActions(interaction.guild.id, 100);
    const userActions = allActions.filter((a) => a.user_id === target.id).slice(0, 8);

    const historyLines = userActions.length
      ? userActions.map((a) => {
          const icon = a.action === 'aufsteigen' ? '⬆️' : a.action === 'absteigen' ? '⬇️' : '🎖️';
          const ts = `<t:${Math.floor(a.timestamp / 1000)}:d>`;
          return `${icon} ${a.old_rank ? a.old_rank + ' → ' : ''}**${a.new_rank}** — ${ts}`;
        }).join('\n')
      : '*Keine Einträge*';

    const rankDisplay = currentRank
      ? (interaction.guild.roles.cache.get(currentRank.role_id)?.toString() || currentRank.role_name)
      : '—';

    const embed = new EmbedBuilder()
      .setTitle(`👤 Teammitglied: ${target.user.tag}`)
      .setThumbnail(target.user.displayAvatarURL())
      .addFields(
        { name: '🎖️ Aktueller Rang', value: rankDisplay, inline: true },
        { name: '📅 Beigetreten', value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:D>`, inline: true },
        { name: '📊 Rang-Änderungen', value: `${userActions.length}`, inline: true },
        { name: '📋 Rang-Historie', value: historyLines, inline: false }
      )
      .setColor(target.displayColor || 0x5865f2)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
