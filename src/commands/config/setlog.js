const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { setGuildConfig } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setlog')
    .setDescription('Setzt den Log-Kanal für Server-Events.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) => o.setName('kanal').setDescription('Log-Kanal').setRequired(true)),
  async execute(interaction) {
    const channel = interaction.options.getChannel('kanal');
    setGuildConfig(interaction.guild.id, 'log_channel', channel.id);
    await interaction.reply({ content: `✅ Log-Kanal auf ${channel} gesetzt.`, flags: MessageFlags.Ephemeral });
  },
};
