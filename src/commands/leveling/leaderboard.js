const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getLeaderboard } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder().setName('leaderboard').setDescription('Zeigt die Top 10 nach XP.'),
  async execute(interaction) {
    const rows = getLeaderboard(interaction.guild.id, 10);
    if (!rows.length) return interaction.reply({ content: '📊 Noch keine Daten vorhanden.' });

    const medals = ['🥇', '🥈', '🥉'];
    const lines = rows.map((r, i) => {
      const prefix = medals[i] || `**${i + 1}.**`;
      return `${prefix} <@${r.user_id}> — Level **${r.level}** | **${r.xp}** XP`;
    });

    const embed = new EmbedBuilder()
      .setTitle('🏆 XP-Rangliste')
      .setDescription(lines.join('\n'))
      .setColor(0xfaa61a)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
