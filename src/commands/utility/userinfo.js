const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Zeigt Infos über einen Nutzer.')
    .addUserOption((o) => o.setName('nutzer').setDescription('Der Nutzer').setRequired(false)),
  async execute(interaction) {
    const member = interaction.options.getMember('nutzer') || interaction.member;
    const user = member.user;
    const roles = member.roles.cache
      .filter((r) => r.id !== interaction.guild.id)
      .sort((a, b) => b.position - a.position)
      .map((r) => r.toString())
      .slice(0, 10)
      .join(', ') || 'Keine';

    const embed = new EmbedBuilder()
      .setTitle(user.tag)
      .setThumbnail(user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: '🆔 ID', value: user.id, inline: true },
        { name: '📅 Account erstellt', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: true },
        { name: '📥 Beigetreten', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`, inline: true },
        { name: `🎭 Rollen (${member.roles.cache.size - 1})`, value: roles, inline: false }
      )
      .setColor(member.displayColor || 0x5865f2)
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};
