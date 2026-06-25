const { EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../database');

module.exports = {
  name: 'messageUpdate',
  async execute(oldMsg, newMsg, client) {
    if (!newMsg.guild || newMsg.author?.bot) return;
    if (oldMsg.content === newMsg.content) return;

    const config = getGuildConfig(newMsg.guild.id);
    if (!config.log_channel) return;

    const channel = newMsg.guild.channels.cache.get(config.log_channel);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setTitle('✏️ Nachricht bearbeitet')
      .setURL(newMsg.url)
      .addFields(
        { name: 'Autor', value: newMsg.author?.tag || 'Unbekannt', inline: true },
        { name: 'Kanal', value: `<#${newMsg.channel.id}>`, inline: true },
        { name: 'Vorher', value: oldMsg.content?.slice(0, 500) || '*Leer*', inline: false },
        { name: 'Nachher', value: newMsg.content?.slice(0, 500) || '*Leer*', inline: false }
      )
      .setColor(0xfaa61a)
      .setTimestamp();

    try { await channel.send({ embeds: [embed] }); } catch {}
  },
};
