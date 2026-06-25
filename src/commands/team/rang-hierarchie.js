const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getRankHierarchy, addRankToHierarchy, removeRankFromHierarchy } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rang-hierarchie')
    .setDescription('Verwaltet die Rang-Hierarchie des Servers.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub.setName('hinzufuegen')
        .setDescription('Fügt eine Rolle zur Hierarchie hinzu.')
        .addRoleOption((o) => o.setName('rolle').setDescription('Die Rolle').setRequired(true))
        .addIntegerOption((o) => o.setName('position').setDescription('Position (1 = niedrigster Rang)').setMinValue(1).setRequired(true))
    )
    .addSubcommand((sub) =>
      sub.setName('entfernen')
        .setDescription('Entfernt eine Rolle aus der Hierarchie.')
        .addRoleOption((o) => o.setName('rolle').setDescription('Die Rolle').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub.setName('anzeigen')
        .setDescription('Zeigt die aktuelle Rang-Hierarchie.')
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'hinzufuegen') {
      const role = interaction.options.getRole('rolle');
      const pos = interaction.options.getInteger('position');
      addRankToHierarchy(interaction.guild.id, pos, role.id, role.name);
      await interaction.reply({
        content: `✅ **${role.name}** wurde als Position **${pos}** in die Hierarchie eingetragen.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    else if (sub === 'entfernen') {
      const role = interaction.options.getRole('rolle');
      removeRankFromHierarchy(interaction.guild.id, role.id);
      await interaction.reply({
        content: `✅ **${role.name}** wurde aus der Hierarchie entfernt.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    else if (sub === 'anzeigen') {
      const hierarchy = getRankHierarchy(interaction.guild.id);
      if (!hierarchy.length) {
        return interaction.reply({ content: '❌ Noch keine Ränge konfiguriert. Nutze `/rang-hierarchie hinzufuegen`.', flags: MessageFlags.Ephemeral });
      }

      const lines = hierarchy.map((r) => {
        const role = interaction.guild.roles.cache.get(r.role_id);
        return `**${r.position}.** ${role ? role.toString() : `@${r.role_name}`} *(${r.role_id})*`;
      });

      const embed = new EmbedBuilder()
        .setTitle('📊 Rang-Hierarchie')
        .setDescription(lines.join('\n'))
        .setColor(0x5865f2)
        .setFooter({ text: `${hierarchy.length} Ränge konfiguriert` })
        .setTimestamp();

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
  },
};
