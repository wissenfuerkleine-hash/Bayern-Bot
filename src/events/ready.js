const { REST, Routes, ActivityType } = require('discord.js');
const config = require('../config');
const { checkActivity } = require('../dienstCheck');

module.exports = {
  name: 'clientReady',
  once: true,
  async execute(client) {
    console.log(`[Bot] Eingeloggt als: ${client.user.tag}`);

    client.user.setActivity('eurem Server 👀', { type: ActivityType.Watching });

    const commands = [...client.commands.values()].map((c) => c.data.toJSON());
    const rest = new REST({ version: '10' }).setToken(config.TOKEN);

    try {
      await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
      console.log(`[Bot] ${commands.length} Slash-Commands global registriert`);
    } catch (err) {
      console.error('[Bot] Fehler beim Registrieren der Commands:', err);
    }

    checkActivity(client);
    setInterval(() => checkActivity(client), config.CHECK_INTERVAL_MS);
  },
};
