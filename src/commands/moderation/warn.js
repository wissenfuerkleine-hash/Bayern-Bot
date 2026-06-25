const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { addWarning, getWarnings } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Verwarnt einen Nutzer.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('nutzer').setDescription('Zu verwarnender Nutzer').setRequired(true))
    .addStringOption((o) => o.setName('grund').setDescription('Begründung').setRequired(true)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const reason = interaction.options.getString('grund');

    if (!target) return interaction.reply({ content: '❌ Nutzer nicht gefunden.', flags: MessageFlags.Ephemeral });
    if (target.user.bot) return interaction.reply({ content: '❌ Bots können nicht verwarnt werden.', flags: MessageFlags.Ephemeral });

    addWarning(interaction.guild.id, target.id, interaction.user.id, reason);
    const total = getWarnings(interaction.guild.id, target.id).length;

    try {
      await target.send(`⚠️ Du wurdest auf **${interaction.guild.name}** verwarnt.\n**Grund:** ${reason}\n**Verwarnungen gesamt:** ${total}`);
    } catch {}

    const embed = new EmbedBuilder()
      .setTitle('⚠️ Verwarnung')
      .addFields(
        { name: 'Nutzer', value: `${target.user.tag}`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Verwarnungen', value: `${total}`, inline: true },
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
