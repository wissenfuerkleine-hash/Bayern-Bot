const { EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../database');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    const config = getGuildConfig(member.guild.id);
    if (!config.welcome_channel) return;

    const channel = member.guild.channels.cache.get(config.welcome_channel);
    if (!channel) return;

    const message = (config.welcome_message || 'Willkommen {user} auf {server}! Du bist Mitglied #{count}.')
      .replace('{user}', member.toString())
      .replace('{server}', member.guild.name)
      .replace('{count}', member.guild.memberCount.toString());

    const embed = new EmbedBuilder()
      .setTitle('👋 Willkommen!')
      .setDescription(message)
      .setThumbnail(member.user.displayAvatarURL())
      .setColor(0x57f287)
      .setTimestamp();

    try { await channel.send({ embeds: [embed] }); } catch {}
  },
};
