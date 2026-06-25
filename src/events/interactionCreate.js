const { MessageFlags } = require('discord.js');
const { handleDienstButton } = require('../dienstCheck');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    try {
      if (interaction.isButton()) {
        const handled = await handleDienstButton(interaction);
        if (handled) return;

        if (interaction.customId === 'ticket_create') {
          await handleTicketCreate(interaction);
          return;
        }
        if (interaction.customId.startsWith('ticket_close_')) {
          await handleTicketCloseButton(interaction);
          return;
        }
        return;
      }

      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
          await command.execute(interaction, client);
        } catch (err) {
          console.error(`[Bot] Fehler bei Command /${interaction.commandName}:`, err);
          const msg = { content: '❌ Beim Ausführen dieses Commands ist ein Fehler aufgetreten.', flags: MessageFlags.Ephemeral };
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp(msg);
          } else {
            await interaction.reply(msg);
          }
        }
      }
    } catch (err) {
      console.error('[Bot] Unbehandelter Fehler in interactionCreate:', err);
    }
  },
};

async function handleTicketCreate(interaction) {
  const { createTicket, getGuildConfig } = require('../database');
  const { ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags } = require('discord.js');

  const guild = interaction.guild;
  const config = getGuildConfig(guild.id);

  const existingChannel = guild.channels.cache.find(
    (c) => c.name === `ticket-${interaction.user.username.toLowerCase()}`
  );
  if (existingChannel) {
    await interaction.reply({ content: `❌ Du hast bereits ein offenes Ticket: ${existingChannel}`, flags: MessageFlags.Ephemeral });
    return;
  }

  const parentId = config.ticket_category || null;
  const channel = await guild.channels.create({
    name: `ticket-${interaction.user.username.toLowerCase()}`,
    type: ChannelType.GuildText,
    parent: parentId,
    permissionOverwrites: [
      { id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
      { id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
    ],
  });

  createTicket(guild.id, channel.id, interaction.user.id);

  const embed = new EmbedBuilder()
    .setTitle('🎫 Ticket geöffnet')
    .setDescription(`Hallo ${interaction.user}! Das Support-Team wird sich bald um dich kümmern.\n\nBeschreibe dein Anliegen so genau wie möglich.`)
    .setColor(0x5865f2)
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket_close_${channel.id}`)
      .setLabel('Ticket schließen 🔒')
      .setStyle(ButtonStyle.Danger)
  );

  await channel.send({ content: `${interaction.user}`, embeds: [embed], components: [row] });
  await interaction.reply({ content: `✅ Dein Ticket wurde erstellt: ${channel}`, flags: MessageFlags.Ephemeral });
}

async function handleTicketCloseButton(interaction) {
  const { getTicket, closeTicketDB } = require('../database');
  const { MessageFlags } = require('discord.js');

  const ticket = getTicket(interaction.guild.id, interaction.channel.id);
  if (!ticket) {
    await interaction.reply({ content: '❌ Kein Ticket in diesem Kanal gefunden.', flags: MessageFlags.Ephemeral });
    return;
  }

  await interaction.reply({ content: '🔒 Ticket wird in 5 Sekunden geschlossen...' });
  closeTicketDB(interaction.guild.id, interaction.channel.id);

  setTimeout(async () => {
    try { await interaction.channel.delete(); } catch {}
  }, 5000);
}
