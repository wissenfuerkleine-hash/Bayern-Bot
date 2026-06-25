const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { setGuildConfig } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setwelcome')
    .setDescription('Setzt den Willkommens-Kanal und die Nachricht.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) => o.setName('kanal').setDescription('Willkommens-Kanal').setRequired(true))
    .addStringOption((o) =>
      o.setName('nachricht')
        .setDescription('Nachricht. Platzhalter: {user}, {server}, {count}')
        .setRequired(false)
    ),
  async execute(interaction) {
    const channel = interaction.options.getChannel('kanal');
    const msg = interaction.options.getString('nachricht');
    setGuildConfig(interaction.guild.id, 'welcome_channel', channel.id);
    if (msg) setGuildConfig(interaction.guild.id, 'welcome_message', msg);
    await interaction.reply({
      content: `✅ Willkommens-Kanal auf ${channel} gesetzt.\n**Nachricht:** ${msg || '*(Standard)*'}`,
      flags: MessageFlags.Ephemeral,
    });
  },
};
