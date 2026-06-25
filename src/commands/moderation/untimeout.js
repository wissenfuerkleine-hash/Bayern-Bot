const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('untimeout')
    .setDescription('Entfernt den Timeout eines Nutzers.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('nutzer').setDescription('Nutzer').setRequired(true)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    if (!target?.moderatable) return interaction.reply({ content: '❌ Aktion nicht möglich.', flags: MessageFlags.Ephemeral });
    await target.timeout(null);
    await interaction.reply({ content: `✅ Timeout von **${target.user.tag}** entfernt.`, flags: MessageFlags.Ephemeral });
  },
};
