const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('wuerfeln')
    .setDescription('Würfle eine Zahl.')
    .addIntegerOption((o) => o.setName('seiten').setDescription('Anzahl der Seiten (Standard: 6)').setMinValue(2).setMaxValue(1000).setRequired(false)),
  async execute(interaction) {
    const sides = interaction.options.getInteger('seiten') || 6;
    const result = Math.floor(Math.random() * sides) + 1;
    const embed = new EmbedBuilder()
      .setTitle(`🎲 W${sides}-Würfel`)
      .setDescription(`Du hast eine **${result}** gewürfelt!`)
      .setColor(0x5865f2);
    await interaction.reply({ embeds: [embed] });
  },
};
