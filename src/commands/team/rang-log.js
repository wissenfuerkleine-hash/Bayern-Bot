const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getRankActions, setGuildConfig } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rang-log')
    .setDescription('Rang-Log-Kanal setzen oder die letzten Rang-Änderungen anzeigen.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub.setName('kanal')
        .setDescription('Setzt den Kanal für Rang-Logs.')
        .addChannelOption((o) => o.setName('kanal').setDescription('Log-Kanal').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub.setName('anzeigen')
        .setDescription('Zeigt die letzten Rang-Änderungen.')
        .addIntegerOption((o) => o.setName('anzahl').setDescription('Anzahl (max 25)').setMinValue(1).setMaxValue(25).setRequired(false))
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'kanal') {
      const channel = interaction.options.getChannel('kanal');
      setGuildConfig(interaction.guild.id, 'rank_log_channel', channel.id);
      return interaction.reply({
        content: `✅ Rang-Log-Kanal auf ${channel} gesetzt. Alle Up-/Down-Ranks werden dort protokolliert.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === 'anzeigen') {
      const limit = interaction.options.getInteger('anzahl') || 10;
      const actions = getRankActions(interaction.guild.id, limit);

      if (!actions.length) {
        return interaction.reply({ content: '📋 Noch keine Rang-Änderungen protokolliert.', flags: MessageFlags.Ephemeral });
      }

      const actionIcons = { aufsteigen: '⬆️', absteigen: '⬇️', 'rang-setzen': '🎖️' };
      const lines = actions.map((a) => {
        const icon = actionIcons[a.action] || '🔄';
        const ts = `<t:${Math.floor(a.timestamp / 1000)}:d>`;
        const change = a.old_rank ? `${a.old_rank} → **${a.new_rank}**` : `**${a.new_rank}**`;
        return `${icon} **${a.user_tag}** | ${change} | von ${a.moderator_tag} | ${ts}`;
      });

      const embed = new EmbedBuilder()
        .setTitle('📋 Rang-Änderungen')
        .setDescription(lines.join('\n'))
        .setColor(0x5865f2)
        .setFooter({ text: `Letzte ${actions.length} Einträge` })
        .setTimestamp();

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
  },
};
