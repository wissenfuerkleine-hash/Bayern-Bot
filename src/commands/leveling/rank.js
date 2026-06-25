const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getLevel, getLevelRank, xpForLevel } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Zeigt deinen aktuellen Level und XP an.')
    .addUserOption((o) => o.setName('nutzer').setDescription('Nutzer').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer') || interaction.member;
    const data = getLevel(interaction.guild.id, target.id);
    const rank = getLevelRank(interaction.guild.id, target.id);
    const needed = xpForLevel(data.level);
    const progress = Math.min(20, Math.floor((data.xp / needed) * 20));
    const bar = '█'.repeat(progress) + '░'.repeat(20 - progress);

    const embed = new EmbedBuilder()
      .setTitle(`⭐ Rang von ${target.user.tag}`)
      .setThumbnail(target.user.displayAvatarURL())
      .addFields(
        { name: '🏆 Rang', value: `#${rank}`, inline: true },
        { name: '📊 Level', value: `${data.level}`, inline: true },
        { name: '✨ XP', value: `${data.xp} / ${needed}`, inline: true },
        { name: 'Fortschritt', value: `\`${bar}\` ${Math.floor((data.xp / needed) * 100)}%`, inline: false }
      )
      .setColor(target.displayColor || 0x5865f2)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
