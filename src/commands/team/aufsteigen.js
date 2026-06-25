const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getRankHierarchy, getGuildConfig, logRankAction } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('aufsteigen')
    .setDescription('Befördert ein Mitglied zum nächsthöheren Rang.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption((o) => o.setName('nutzer').setDescription('Mitglied').setRequired(true))
    .addStringOption((o) => o.setName('grund').setDescription('Begründung').setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const reason = interaction.options.getString('grund') || 'Kein Grund angegeben';

    if (!target) return interaction.reply({ content: '❌ Nutzer nicht gefunden.', flags: MessageFlags.Ephemeral });
    if (target.user.bot) return interaction.reply({ content: '❌ Bots können nicht befördert werden.', flags: MessageFlags.Ephemeral });

    const hierarchy = getRankHierarchy(interaction.guild.id);
    if (!hierarchy.length) {
      return interaction.reply({ content: '❌ Keine Rang-Hierarchie konfiguriert. Nutze `/rang-hierarchie hinzufuegen`.', flags: MessageFlags.Ephemeral });
    }

    const memberRoleIds = target.roles.cache.map((r) => r.id);
    const currentRankEntry = hierarchy.slice().reverse().find((r) => memberRoleIds.includes(r.role_id));

    if (!currentRankEntry) {
      return interaction.reply({
        content: `❌ **${target.user.tag}** hat keinen Rang aus der Hierarchie. Nutze zuerst \`/rang-setzen\`.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const nextRank = hierarchy.find((r) => r.position > currentRankEntry.position);
    if (!nextRank) {
      return interaction.reply({
        content: `❌ **${target.user.tag}** ist bereits beim höchsten Rang (**${currentRankEntry.role_name}**).`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const oldRole = interaction.guild.roles.cache.get(currentRankEntry.role_id);
    const newRole = interaction.guild.roles.cache.get(nextRank.role_id);

    if (!newRole) return interaction.reply({ content: `❌ Ziel-Rolle nicht gefunden (ID: ${nextRank.role_id}).`, flags: MessageFlags.Ephemeral });

    await target.roles.remove(currentRankEntry.role_id, `Beförderung durch ${interaction.user.tag}`);
    await target.roles.add(nextRank.role_id, `Beförderung durch ${interaction.user.tag}`);

    logRankAction(
      interaction.guild.id, target.id, target.user.tag,
      interaction.user.id, interaction.user.tag,
      'aufsteigen', currentRankEntry.role_name, nextRank.role_name, reason
    );

    const embed = new EmbedBuilder()
      .setTitle('⬆️ Beförderung')
      .setDescription(`${target} wurde befördert!`)
      .addFields(
        { name: '👤 Mitglied', value: target.user.tag, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '\u200b', value: '\u200b', inline: true },
        { name: '📉 Alter Rang', value: oldRole ? oldRole.toString() : currentRankEntry.role_name, inline: true },
        { name: '📈 Neuer Rang', value: newRole.toString(), inline: true },
        { name: '\u200b', value: '\u200b', inline: true },
        { name: '📝 Grund', value: reason, inline: false }
      )
      .setColor(0x57f287)
      .setThumbnail(target.user.displayAvatarURL())
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await sendRankLog(interaction, embed);

    try {
      await target.send({
        embeds: [new EmbedBuilder()
          .setTitle('⬆️ Du wurdest befördert!')
          .setDescription(`Auf **${interaction.guild.name}** wurdest du befördert.`)
          .addFields(
            { name: 'Alter Rang', value: currentRankEntry.role_name, inline: true },
            { name: 'Neuer Rang', value: nextRank.role_name, inline: true },
            { name: 'Begründung', value: reason, inline: false }
          )
          .setColor(0x57f287)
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
