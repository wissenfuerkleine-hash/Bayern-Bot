const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { isPaused, setPaused } = require('../../dienstCheck');

module.exports = {
  data: new SlashCommandBuilder().setName('pause').setDescription('Pausiert die Aktivitätsprüfungen.'),
  async execute(interaction) {
    if (isPaused()) return interaction.reply({ content: '⏸️ Die Prüfungen sind bereits pausiert.', flags: MessageFlags.Ephemeral });
    setPaused(true);
    await interaction.reply({ content: '⏸️ Aktivitätsprüfungen wurden **pausiert**.', flags: MessageFlags.Ephemeral });
  },
};
