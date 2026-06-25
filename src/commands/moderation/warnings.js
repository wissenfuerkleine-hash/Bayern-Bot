const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { getWarnings } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('Zeigt die Verwarnungen eines Nutzers.')
    .addUserOption((o) => o.setName('nutzer').setDescription('Nutzer').setRequired(true)),
  async execute(interaction) {
    const target = interaction.options.getUser('nutzer');
    const warns = getWarnings(interaction.guild.id, target.id);

    if (warns.length === 0) {
      return interaction.reply({ content: `✅ **${target.tag}** hat keine Verwarnungen.`, flags: MessageFlags.Ephemeral });
    }

    const list = warns
      .slice(0, 10)
      .map((w, i) => `**${i + 1}.** ${w.reason} — <@${w.moderator_id}> • <t:${Math.floor(w.timestamp / 1000)}:d>`)
      .join('\n');

    const embed = new EmbedBuilder()
      .setTitle(`⚠️ Verwarnungen von ${target.tag}`)
      .setDescription(list)
      .setColor(0xfaa61a)
      .setFooter({ text: `${warns.length} Verwarnungen gesamt` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
