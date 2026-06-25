const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

const ANSWERS = [
  '✅ Ja, definitiv!', '✅ Ohne jeden Zweifel.', '✅ Ganz sicher!', '✅ Du kannst darauf zählen.',
  '✅ Ja, das sehe ich so.', '🤔 Frag später nochmal.', '🤔 Ich kann das jetzt nicht sagen.',
  '🤔 Konzentriere dich und frag nochmal.', '❌ Ich glaube nicht.', '❌ Meine Quellen sagen Nein.',
  '❌ Die Aussichten sehen nicht gut aus.', '❌ Vergiss es!',
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('8ball')
    .setDescription('Frag die magische 8-Ball!')
    .addStringOption((o) => o.setName('frage').setDescription('Deine Frage').setRequired(true)),
  async execute(interaction) {
    const question = interaction.options.getString('frage');
    const answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];

    const embed = new EmbedBuilder()
      .setTitle('🎱 Magische 8-Ball')
      .addFields(
        { name: '❓ Frage', value: question },
        { name: '🔮 Antwort', value: answer }
      )
      .setColor(0x2c2f33)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
