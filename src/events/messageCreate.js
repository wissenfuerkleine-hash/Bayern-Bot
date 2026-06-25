const { EmbedBuilder } = require('discord.js');
const { addXP, getGuildConfig } = require('../database');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    const xp = Math.floor(Math.random() * 11) + 5;
    const result = addXP(message.guild.id, message.author.id, xp);

    if (result.leveledUp) {
      const config = getGuildConfig(message.guild.id);
      const embed = new EmbedBuilder()
        .setTitle('⬆️ Level Up!')
        .setDescription(`${message.author} ist jetzt **Level ${result.newLevel}**! 🎉`)
        .setColor(0xfaa61a)
        .setThumbnail(message.author.displayAvatarURL());

      const target = config.log_channel
        ? message.guild.channels.cache.get(config.log_channel)
        : message.channel;

      try { await target?.send({ embeds: [embed] }); } catch {}
    }
  },
};
