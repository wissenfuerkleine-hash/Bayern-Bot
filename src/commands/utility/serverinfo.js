const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('serverinfo').setDescription('Zeigt Infos über den Server.'),
  async execute(interaction) {
    const g = interaction.guild;
    await g.fetch();
    const embed = new EmbedBuilder()
      .setTitle(g.name)
      .setThumbnail(g.iconURL())
      .addFields(
        { name: '👑 Besitzer', value: `<@${g.ownerId}>`, inline: true },
        { name: '👥 Mitglieder', value: `${g.memberCount}`, inline: true },
        { name: '📅 Erstellt', value: `<t:${Math.floor(g.createdTimestamp / 1000)}:D>`, inline: true },
        { name: '💬 Kanäle', value: `${g.channels.cache.size}`, inline: true },
        { name: '🎭 Rollen', value: `${g.roles.cache.size}`, inline: true },
        { name: '😀 Emojis', value: `${g.emojis.cache.size}`, inline: true }
      )
      .setColor(0x5865f2)
      .setFooter({ text: `ID: ${g.id}` })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};
