const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getGuildConfig } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bannt einen Nutzer vom Server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('nutzer').setDescription('Zu bannender Nutzer').setRequired(true))
    .addStringOption((o) => o.setName('grund').setDescription('Begründung').setRequired(false))
    .addIntegerOption((o) => o.setName('tage').setDescription('Nachrichten löschen (Tage, 0-7)').setMinValue(0).setMaxValue(7).setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const reason = interaction.options.getString('grund') || 'Kein Grund angegeben';
    const days = interaction.options.getInteger('tage') || 0;

    if (!target) return interaction.reply({ content: '❌ Nutzer nicht gefunden.', flags: MessageFlags.Ephemeral });
    if (!target.bannable) return interaction.reply({ content: '❌ Dieser Nutzer kann nicht gebannt werden.', flags: MessageFlags.Ephemeral });
    if (target.id === interaction.user.id) return interaction.reply({ content: '❌ Du kannst dich nicht selbst bannen.', flags: MessageFlags.Ephemeral });

    try { await target.send(`🔨 Du wurdest von **${interaction.guild.name}** gebannt.\n**Grund:** ${reason}`); } catch {}

    await target.ban({ deleteMessageDays: days, reason: `${interaction.user.tag}: ${reason}` });

    const embed = new EmbedBuilder()
      .setTitle('🔨 Nutzer gebannt')
      .addFields(
        { name: 'Nutzer', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Grund', value: reason, inline: false }
      )
      .setColor(0xed4245)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await logAction(interaction, embed);
  },
};

async function logAction(interaction, embed) {
  const { getGuildConfig } = require('../../database');
  const config = getGuildConfig(interaction.guild.id);
  if (!config.log_channel) return;
  const ch = interaction.guild.channels.cache.get(config.log_channel);
  try { await ch?.send({ embeds: [embed] }); } catch {}
}
