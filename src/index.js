const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const config = require('./config');
const handler = require('./handler');
const { startWebServer } = require('./web/server');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember],
});

client.commands = new Collection();

handler.loadCommands(client);
handler.loadEvents(client);

startWebServer(client);

client.on('error', (err) => console.error('[Bot] Client-Fehler:', err));
process.on('unhandledRejection', (err) => console.error('[Bot] Unhandled rejection:', err));

client.login(config.TOKEN);
