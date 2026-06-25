const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Löscht Nachrichten im Kanal.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((o) => o.setName('anzahl').setDescription('Anzahl (1-100)').setMinValue(1).setMaxValue(100).setRequired(true))
    .addUserOption((o) => o.setName('nutzer').setDescription('Nur Nachrichten von diesem Nutzer').setRequired(false)),
  async execute(interaction) {
    const amount = interaction.options.getInteger('anzahl');
    const filterUser = interaction.options.getUser('nutzer');

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const messages = await interaction.channel.messages.fetch({ limit: 100 });
    let toDelete = [...messages.values()].filter((m) => Date.now() - m.createdTimestamp < 1209600000);

    if (filterUser) toDelete = toDelete.filter((m) => m.author.id === filterUser.id);
    toDelete = toDelete.slice(0, amount);

    const deleted = await interaction.channel.bulkDelete(toDelete, true);
    await interaction.editReply({ content: `✅ **${deleted.size}** Nachricht(en) gelöscht.` });
  },
};
