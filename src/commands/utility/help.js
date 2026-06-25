const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

const CATEGORIES = {
  utility: { label: '🔧 Utility', commands: ['ping', 'serverinfo', 'userinfo', 'help'] },
  moderation: { label: '🔨 Moderation', commands: ['ban', 'kick', 'warn', 'warnings', 'clearwarns', 'timeout', 'untimeout', 'purge'] },
  config: { label: '⚙️ Config', commands: ['setlog', 'setwelcome'] },
  team: { label: '👥 Teamverwaltung', commands: ['rang-hierarchie', 'aufsteigen', 'absteigen', 'rang-setzen', 'rang-log', 'team', 'teammitglied'] },
  leveling: { label: '⭐ Leveling', commands: ['rank', 'leaderboard'] },
  economy: { label: '💰 Economy', commands: ['balance', 'daily', 'work', 'pay'] },
  fun: { label: '🎉 Fun', commands: ['8ball', 'avatar', 'coinflip', 'wuerfeln'] },
  tickets: { label: '🎫 Tickets', commands: ['ticket-setup', 'ticket-close'] },
  dienst: { label: '📋 Dienst', commands: ['pause', 'fortsetzen', 'statistik'] },
};

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('Zeigt alle Commands an.'),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle('📖 Command-Übersicht')
      .setDescription('Hier sind alle verfügbaren Commands:')
      .setColor(0x5865f2)
      .setTimestamp();

    for (const [, cat] of Object.entries(CATEGORIES)) {
      embed.addFields({
        name: cat.label,
        value: cat.commands.map((c) => `\`/${c}\``).join(' '),
        inline: false,
      });
    }

    embed.setFooter({ text: `${Object.values(CATEGORIES).flatMap((c) => c.commands).length} Commands total` });
    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
