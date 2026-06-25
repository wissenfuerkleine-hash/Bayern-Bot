const { EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../database');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member, client) {
    const config = getGuildConfig(member.guild.id);
    if (!config.log_channel) return;

    const channel = member.guild.channels.cache.get(config.log_channel);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setTitle('📤 Mitglied verlassen')
      .setDescription(`${member.user.tag} hat den Server verlassen.`)
      .setThumbnail(member.user.displayAvatarURL())
      .setColor(0xed4245)
      .setTimestamp();

    try { await channel.send({ embeds: [embed] }); } catch {}
  },
};
