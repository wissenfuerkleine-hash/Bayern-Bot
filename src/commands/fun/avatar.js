const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription('Zeigt den Avatar eines Nutzers.')
    .addUserOption((o) => o.setName('nutzer').setDescription('Nutzer').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getMember('nutzer') || interaction.member;
    const url = target.user.displayAvatarURL({ size: 1024 });

    const embed = new EmbedBuilder()
      .setTitle(`🖼️ Avatar von ${target.user.tag}`)
      .setImage(url)
      .setColor(target.displayColor || 0x5865f2)
      .setURL(url);

    await interaction.reply({ embeds: [embed] });
  },
};
