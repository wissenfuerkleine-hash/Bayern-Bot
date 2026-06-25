const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { getEconomy, addCoins, setLastWork } = require('../../database');

const COOLDOWN = 3600000;
const JOBS = [
  'Du hast als Pizzabote gearbeitet',
  'Du hast Code für einen Startup geschrieben',
  'Du hast Pakete ausgeliefert',
  'Du hast als Barista gearbeitet',
  'Du hast Hunde ausgeführt',
  'Du hast als Streamhelfer gearbeitet',
  'Du hast eine Umfrage ausgefüllt',
  'Du hast als Nachhilfelehrer gearbeitet',
  'Du hast Musik produziert',
  'Du hast als Moderator auf einem Forum gearbeitet',
];

module.exports = {
  data: new SlashCommandBuilder().setName('work').setDescription('Arbeite für Coins (alle 1h).'),
  async execute(interaction) {
    const data = getEconomy(interaction.guild.id, interaction.user.id);
    const remaining = COOLDOWN - (Date.now() - data.last_work);

    if (remaining > 0) {
      const mins = Math.floor(remaining / 60000);
      return interaction.reply({
        content: `⏳ Du musst noch **${mins} Minuten** warten, bevor du wieder arbeiten kannst.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const earned = Math.floor(Math.random() * 151) + 50;
    const job = JOBS[Math.floor(Math.random() * JOBS.length)];
    addCoins(interaction.guild.id, interaction.user.id, earned);
    setLastWork(interaction.guild.id, interaction.user.id);

    const embed = new EmbedBuilder()
      .setTitle('💼 Arbeit abgeschlossen!')
      .setDescription(`${job} und **${earned} 🪙 Coins** verdient!`)
      .setColor(0x57f287)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
