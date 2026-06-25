const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { getEconomy, addCoins, setLastDaily } = require('../../database');

const COOLDOWN = 86400000;

module.exports = {
  data: new SlashCommandBuilder().setName('daily').setDescription('Kassiere deine tägliche Belohnung (alle 24h).'),
  async execute(interaction) {
    const data = getEconomy(interaction.guild.id, interaction.user.id);
    const remaining = COOLDOWN - (Date.now() - data.last_daily);

    if (remaining > 0) {
      const hrs = Math.floor(remaining / 3600000);
      const mins = Math.floor((remaining % 3600000) / 60000);
      return interaction.reply({
        content: `⏳ Noch **${hrs}h ${mins}m** bis zur nächsten Daily-Belohnung.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const reward = Math.floor(Math.random() * 401) + 100;
    addCoins(interaction.guild.id, interaction.user.id, reward);
    setLastDaily(interaction.guild.id, interaction.user.id);

    const newData = getEconomy(interaction.guild.id, interaction.user.id);
    const embed = new EmbedBuilder()
      .setTitle('💎 Daily-Belohnung!')
      .setDescription(`Du hast **${reward} 🪙 Coins** erhalten!\n\nNeuer Kontostand: **${newData.coins.toLocaleString('de-DE')} 🪙**`)
      .setColor(0x57f287)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
