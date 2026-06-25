const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { getRankHierarchy } = require('../../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('team')
    .setDescription('Zeigt alle Teammitglieder geordnet nach Rang.'),

  async execute(interaction) {
    await interaction.deferReply();

    const guild = interaction.guild;
    const hierarchy = getRankHierarchy(guild.id);

    if (!hierarchy.length) {
      return interaction.editReply({ content: '❌ Keine Rang-Hierarchie konfiguriert. Nutze `/rang-hierarchie hinzufuegen`.' });
    }

    if (guild.members.cache.size <= 1) {
      try { await guild.members.fetch(); } catch {}
    }

    const embed = new EmbedBuilder()
      .setTitle(`👥 Team — ${guild.name}`)
      .setColor(0x5865f2)
      .setThumbnail(guild.iconURL())
      .setTimestamp();

    let totalCount = 0;
    const reversedHierarchy = [...hierarchy].reverse();

    for (const rank of reversedHierarchy) {
      const role = guild.roles.cache.get(rank.role_id);
      if (!role) continue;

      const members = guild.members.cache.filter(
        (m) => m.roles.cache.has(rank.role_id) && !m.user.bot
      );

      if (members.size === 0) continue;
      totalCount += members.size;

      const memberList = members.map((m) => `<@${m.id}>`).join(', ');
      embed.addFields({
        name: `${role.name} (${members.size})`,
        value: memberList.slice(0, 1024),
        inline: false,
      });
    }

    if (totalCount === 0) {
      return interaction.editReply({ content: '📋 Keine Mitglieder mit Rang-Rollen gefunden.' });
    }

    embed.setFooter({ text: `${totalCount} Teammitglieder gesamt` });
    await interaction.editReply({ embeds: [embed] });
  },
};
