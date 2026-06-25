const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { getEconomy, addCoins } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pay')
    .setDescription('Überweis Coins an einen anderen Nutzer.')
    .addUserOption((o) => o.setName('nutzer').setDescription('Empfänger').setRequired(true))
    .addIntegerOption((o) => o.setName('betrag').setDescription('Betrag').setMinValue(1).setRequired(true)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer');
    const amount = interaction.options.getInteger('betrag');

    if (!target || target.user.bot) return interaction.reply({ content: '❌ Ungültiger Nutzer.', flags: MessageFlags.Ephemeral });
    if (target.id === interaction.user.id) return interaction.reply({ content: '❌ Du kannst dir selbst keine Coins schicken.', flags: MessageFlags.Ephemeral });

    const senderData = getEconomy(interaction.guild.id, interaction.user.id);
    if (senderData.coins < amount) {
      return interaction.reply({ content: `❌ Du hast nur **${senderData.coins} 🪙**. Nicht genug!`, flags: MessageFlags.Ephemeral });
    }

    addCoins(interaction.guild.id, interaction.user.id, -amount);
    addCoins(interaction.guild.id, target.id, amount);

    await interaction.reply({ content: `✅ Du hast **${amount} 🪙 Coins** an ${target} überwiesen.` });
  },
};
