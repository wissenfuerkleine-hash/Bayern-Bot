const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('ping').setDescription('Zeigt die Bot-Latenz an.'),
  async execute(interaction) {
    const sent = await interaction.reply({ content: '📡 Messe...', fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    const embed = new EmbedBuilder()
      .setTitle('🏓 Pong!')
      .addFields(
        { name: 'Bot-Latenz', value: `${latency}ms`, inline: true },
        { name: 'API-Latenz', value: `${Math.round(interaction.client.ws.ping)}ms`, inline: true }
      )
      .setColor(0x5865f2);
    await interaction.editReply({ content: null, embeds: [embed] });
  },
};
