const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { setGuildConfig } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket-setup')
    .setDescription('Richtet das Ticket-System ein.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) => o.setName('kanal').setDescription('Kanal für den Ticket-Button').setRequired(true))
    .addChannelOption((o) => o.setName('kategorie').setDescription('Kategorie für neue Tickets').setRequired(false)),
  async execute(interaction) {
    const channel = interaction.options.getChannel('kanal');
    const category = interaction.options.getChannel('kategorie');

    if (category) setGuildConfig(interaction.guild.id, 'ticket_category', category.id);

    const embed = new EmbedBuilder()
      .setTitle('🎫 Support-Tickets')
      .setDescription('Klicke auf den Button unten, um ein Ticket zu öffnen.\nUnser Team wird sich so schnell wie möglich bei dir melden!')
      .setColor(0x5865f2)
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_create')
        .setLabel('Ticket erstellen 🎫')
        .setStyle(ButtonStyle.Primary)
    );

    await channel.send({ embeds: [embed], components: [row] });
    await interaction.reply({ content: `✅ Ticket-System in ${channel} eingerichtet.`, flags: MessageFlags.Ephemeral });
  },
};
