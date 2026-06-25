const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { getTicket, closeTicketDB } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket-close')
    .setDescription('Schließt das aktuelle Ticket.'),
  async execute(interaction) {
    const ticket = getTicket(interaction.guild.id, interaction.channel.id);
    if (!ticket) {
      return interaction.reply({ content: '❌ Kein Ticket in diesem Kanal.', flags: MessageFlags.Ephemeral });
    }

    await interaction.reply({ content: '🔒 Ticket wird in 5 Sekunden geschlossen...' });
    closeTicketDB(interaction.guild.id, interaction.channel.id);

    setTimeout(async () => {
      try { await interaction.channel.delete(); } catch {}
    }, 5000);
  },
};
