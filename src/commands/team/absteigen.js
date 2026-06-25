const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getRankHierarchy, getGuildConfig, logRankAction } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('absteigen')
    .setDescription('Degradiert ein Mitglied zum nächstniedrigeren Rang.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption((o) => o.setName('nutzer').setDescription('Mitglied').setRequired(true))
    .addStringOption((o) => o.setName('grund').setDescription('Begründung').setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const reason = interaction.options.getString('grund') || 'Kein Grund angegeben';

    if (!target) return interaction.reply({ content: '❌ Nutzer nicht gefunden.', flags: MessageFlags.Ephemeral });

    const hierarchy = getRankHierarchy(interaction.guild.id);
    if (!hierarchy.length) {
      return interaction.reply({ content: '❌ Keine Rang-Hierarchie konfiguriert.', flags: MessageFlags.Ephemeral });
    }

    const memberRoleIds = target.roles.cache.map((r) => r.id);
    const currentRankEntry = hierarchy.slice().reverse().find((r) => memberRoleIds.includes(r.role_id));

    if (!currentRankEntry) {
      return interaction.reply({
        content: `❌ **${target.user.tag}** hat keinen Rang aus der Hierarchie.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const prevRank = [...hierarchy].reverse().find((r) => r.position < currentRankEntry.position);
    if (!prevRank) {
      return interaction.reply({
        content: `❌ **${target.user.tag}** ist bereits beim niedrigsten Rang (**${currentRankEntry.role_name}**).`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const oldRole = interaction.guild.roles.cache.get(currentRankEntry.role_id);
    const newRole = interaction.guild.roles.cache.get(prevRank.role_id);
    if (!newRole) return interaction.reply({ content: `❌ Ziel-Rolle nicht gefunden.`, flags: MessageFlags.Ephemeral });

    await target.roles.remove(currentRankEntry.role_id, `Degradierung durch ${interaction.user.tag}`);
    await target.roles.add(prevRank.role_id, `Degradierung durch ${interaction.user.tag}`);

    logRankAction(
      interaction.guild.id, target.id, target.user.tag,
      interaction.user.id, interaction.user.tag,
      'absteigen', currentRankEntry.role_name, prevRank.role_name, reason
    );

    const embed = new EmbedBuilder()
      .setTitle('⬇️ Degradierung')
      .setDescription(`${target} wurde degradiert.`)
      .addFields(
        { name: '👤 Mitglied', value: target.user.tag, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '\u200b', value: '\u200b', inline: true },
        { name: '📈 Alter Rang', value: oldRole ? oldRole.toString() : currentRankEntry.role_name, inline: true },
        { name: '📉 Neuer Rang', value: newRole.toString(), inline: true },
        { name: '\u200b', value: '\u200b', inline: true },
        { name: '📝 Grund', value: reason, inline: false }
      )
      .setColor(0xed4245)
      .setThumbnail(target.user.displayAvatarURL())
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await sendRankLog(interaction, embed);

    try {
      await target.send({
        embeds: [new EmbedBuilder()
          .setTitle('⬇️ Rang geändert')
          .setDescription(`Auf **${interaction.guild.name}** wurde dein Rang geändert.`)
          .addFields(
            { name: 'Alter Rang', value: currentRankEntry.role_name, inline: true },
            { name: 'Neuer Rang', value: prevRank.role_name, inline: true },
            { name: 'Begründung', value: reason, inline: false }
          )
          .setColor(0xed4245)
          .setTimestamp()],
      });
    } catch {}
  },
};

async function sendRankLog(interaction, embed) {
  const config = getGuildConfig(interaction.guild.id);
  const channelId = config.rank_log_channel || config.log_channel;
  if (!channelId) return;
  const ch = interaction.guild.channels.cache.get(channelId);
  try { await ch?.send({ embeds: [embed] }); } catch {}
}
