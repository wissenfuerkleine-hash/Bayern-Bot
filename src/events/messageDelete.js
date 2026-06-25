const { EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../database');

module.exports = {
  name: 'messageDelete',
  async execute(message, client) {
    if (!message.guild || message.author?.bot) return;

    const config = getGuildConfig(message.guild.id);
    if (!config.log_channel) return;

    const channel = message.guild.channels.cache.get(config.log_channel);
    if (!channel || channel.id === message.channel.id) return;

    const embed = new EmbedBuilder()
      .setTitle('🗑️ Nachricht gelöscht')
      .addFields(
        { name: 'Autor', value: message.author?.tag || 'Unbekannt', inline: true },
        { name: 'Kanal', value: `<#${message.channel.id}>`, inline: true },
        { name: 'Inhalt', value: message.content?.slice(0, 1000) || '*Kein Text*', inline: false }
      )
      .setColor(0xed4245)
      .setTimestamp();

    try { await channel.send({ embeds: [embed] }); } catch {}
  },
};
