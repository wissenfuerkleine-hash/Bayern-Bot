const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kickt einen Nutzer vom Server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((o) => o.setName('nutzer').setDescription('Zu kickender Nutzer').setRequired(true))
    .addStringOption((o) => o.setName('grund').setDescription('Begründung').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const reason = interaction.options.getString('grund') || 'Kein Grund angegeben';

    if (!target) return interaction.reply({ content: '❌ Nutzer nicht gefunden.', flags: MessageFlags.Ephemeral });
    if (!target.kickable) return interaction.reply({ content: '❌ Dieser Nutzer kann nicht gekickt werden.', flags: MessageFlags.Ephemeral });
    if (target.id === interaction.user.id) return interaction.reply({ content: '❌ Du kannst dich nicht selbst kicken.', flags: MessageFlags.Ephemeral });

    try { await target.send(`👢 Du wurdest von **${interaction.guild.name}** gekickt.\n**Grund:** ${reason}`); } catch {}

    await target.kick(`${interaction.user.tag}: ${reason}`);

    const embed = new EmbedBuilder()
      .setTitle('👢 Nutzer gekickt')
      .addFields(
        { name: 'Nutzer', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Grund', value: reason, inline: false }
      )
      .setColor(0xfaa61a)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    const { getGuildConfig } = require('../../database');
    const config = getGuildConfig(interaction.guild.id);
    if (config.log_channel) {
      const ch = interaction.guild.channels.cache.get(config.log_channel);
      try { await ch?.send({ embeds: [embed] }); } catch {}
    }
  },
};
