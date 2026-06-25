const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { clearWarnings } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clearwarns')
    .setDescription('Löscht alle Verwarnungen eines Nutzers.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('nutzer').setDescription('Nutzer').setRequired(true)),
  async execute(interaction) {
    const target = interaction.options.getUser('nutzer');
    const result = clearWarnings(interaction.guild.id, target.id);
    await interaction.reply({
      content: `✅ **${result.changes}** Verwarnung(en) von **${target.tag}** gelöscht.`,
      flags: MessageFlags.Ephemeral,
    });
  },
};
