const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getRankHierarchy, getRankByRole, getGuildConfig, logRankAction } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rang-setzen')
    .setDescription('Setzt einen bestimmten Rang für ein Mitglied (alle anderen Hierarchie-Rollen werden entfernt).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption((o) => o.setName('nutzer').setDescription('Mitglied').setRequired(true))
    .addRoleOption((o) => o.setName('rang').setDescription('Ziel-Rang').setRequired(true))
    .addStringOption((o) => o.setName('grund').setDescription('Begründung').setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const targetRole = interaction.options.getRole('rang');
    const reason = interaction.options.getString('grund') || 'Kein Grund angegeben';

    if (!target) return interaction.reply({ content: '❌ Nutzer nicht gefunden.', flags: MessageFlags.Ephemeral });

    const hierarchy = getRankHierarchy(interaction.guild.id);
    const newRankEntry = hierarchy.find((r) => r.role_id === targetRole.id);
    if (!newRankEntry) {
      return interaction.reply({
        content: `❌ **${targetRole.name}** ist nicht in der Rang-Hierarchie. Zuerst mit \`/rang-hierarchie hinzufuegen\` eintragen.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const memberRoleIds = target.roles.cache.map((r) => r.id);
    const currentRankEntry = hierarchy.slice().reverse().find((r) => memberRoleIds.includes(r.role_id));

    const toRemove = hierarchy.filter((r) => memberRoleIds.includes(r.role_id) && r.role_id !== targetRole.id).map((r) => r.role_id);
    for (const roleId of toRemove) {
      await target.roles.remove(roleId, `Rang-Setzung durch ${interaction.user.tag}`).catch(() => {});
    }
    await target.roles.add(targetRole.id, `Rang-Setzung durch ${interaction.user.tag}`);

    logRankAction(
      interaction.guild.id, target.id, target.user.tag,
      interaction.user.id, interaction.user.tag,
      'rang-setzen',
      currentRankEntry ? currentRankEntry.role_name : null,
      newRankEntry.role_name, reason
    );

    const embed = new EmbedBuilder()
      .setTitle('🎖️ Rang gesetzt')
      .addFields(
        { name: '👤 Mitglied', value: target.user.tag, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '\u200b', value: '\u200b', inline: true },
        { name: '📉 Vorheriger Rang', value: currentRankEntry ? currentRankEntry.role_name : '—', inline: true },
        { name: '🎖️ Neuer Rang', value: targetRole.toString(), inline: true },
        { name: '\u200b', value: '\u200b', inline: true },
        { name: '📝 Grund', value: reason, inline: false }
      )
      .setColor(0x5865f2)
      .setThumbnail(target.user.displayAvatarURL())
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    const config = getGuildConfig(interaction.guild.id);
    const channelId = config.rank_log_channel || config.log_channel;
    if (channelId) {
      const ch = interaction.guild.channels.cache.get(channelId);
      try { await ch?.send({ embeds: [embed] }); } catch {}
    }
  },
};
