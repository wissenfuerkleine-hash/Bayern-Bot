const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Gibt einem Nutzer einen Timeout.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('nutzer').setDescription('Nutzer').setRequired(true))
    .addIntegerOption((o) => o.setName('minuten').setDescription('Dauer in Minuten (max 40320)').setMinValue(1).setMaxValue(40320).setRequired(true))
    .addStringOption((o) => o.setName('grund').setDescription('Begründung').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const minutes = interaction.options.getInteger('minuten');
    const reason = interaction.options.getString('grund') || 'Kein Grund angegeben';

    if (!target?.moderatable) return interaction.reply({ content: '❌ Nutzer kann nicht getimeoutet werden.', flags: MessageFlags.Ephemeral });

    await target.timeout(minutes * 60 * 1000, reason);

    const embed = new EmbedBuilder()
      .setTitle('⏱️ Timeout')
      .addFields(
        { name: 'Nutzer', value: target.user.tag, inline: true },
        { name: 'Dauer', value: `${minutes} Minuten`, inline: true },
        { name: 'Grund', value: reason, inline: false }
      )
      .setColor(0xfaa61a)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
