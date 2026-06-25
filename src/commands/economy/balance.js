const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getEconomy } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Zeigt deinen Kontostand an.')
    .addUserOption((o) => o.setName('nutzer').setDescription('Nutzer').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer') || interaction.member;
    const data = getEconomy(interaction.guild.id, target.id);

    const embed = new EmbedBuilder()
      .setTitle(`💰 Kontostand von ${target.user.tag}`)
      .setDescription(`**${data.coins.toLocaleString('de-DE')} 🪙 Coins**`)
      .setColor(0xfaa61a)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
