const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('coinflip').setDescription('Wirf eine Münze!'),
  async execute(interaction) {
    const result = Math.random() < 0.5 ? 'Kopf 👑' : 'Zahl 🔢';
    const embed = new EmbedBuilder()
      .setTitle('🪙 Münzwurf')
      .setDescription(`**${result}**`)
      .setColor(0xfaa61a);
    await interaction.reply({ embeds: [embed] });
  },
};
