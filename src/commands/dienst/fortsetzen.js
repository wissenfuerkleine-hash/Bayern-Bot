const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { isPaused, setPaused } = require('../../dienstCheck');

module.exports = {
  data: new SlashCommandBuilder().setName('fortsetzen').setDescription('Setzt die Aktivitätsprüfungen fort.'),
  async execute(interaction) {
    if (!isPaused()) return interaction.reply({ content: '▶️ Die Prüfungen laufen bereits.', flags: MessageFlags.Ephemeral });
    setPaused(false);
    await interaction.reply({ content: '▶️ Aktivitätsprüfungen wurden **fortgesetzt**.', flags: MessageFlags.Ephemeral });
  },
};
