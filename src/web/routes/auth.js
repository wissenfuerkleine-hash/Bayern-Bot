const express = require('express');
const axios = require('axios');
const config = require('../../config');

const router = express.Router();

const DISCORD_API = 'https://discord.com/api/v10';
const SCOPES = 'identify guilds';

router.get('/login', (req, res) => {
  if (!config.CLIENT_ID) {
    return res.send('❌ DISCORD_CLIENT_ID nicht gesetzt. Bitte in Railway konfigurieren.');
  }
  const params = new URLSearchParams({
    client_id: config.CLIENT_ID,
    redirect_uri: `${config.DASHBOARD_URL}/auth/callback`,
    response_type: 'code',
    scope: SCOPES,
  });
  res.redirect(`https://discord.com/api/oauth2/authorize?${params}`);
});

router.get('/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.redirect('/');

  try {
    const tokenRes = await axios.post(
      `${DISCORD_API}/oauth2/token`,
      new URLSearchParams({
        client_id: config.CLIENT_ID,
        client_secret: config.CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${config.DASHBOARD_URL}/auth/callback`,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const { access_token } = tokenRes.data;

    const [userRes, guildsRes] = await Promise.all([
      axios.get(`${DISCORD_API}/users/@me`, { headers: { Authorization: `Bearer ${access_token}` } }),
      axios.get(`${DISCORD_API}/users/@me/guilds`, { headers: { Authorization: `Bearer ${access_token}` } }),
    ]);

    req.session.user = {
      id: userRes.data.id,
      username: userRes.data.username,
      discriminator: userRes.data.discriminator,
      avatar: userRes.data.avatar,
      guilds: guildsRes.data,
    };
    req.session.accessToken = access_token;

    res.redirect('/dashboard');
  } catch (err) {
    console.error('[Auth] OAuth2-Fehler:', err.response?.data || err.message);
    res.redirect('/?error=auth_failed');
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

module.exports = router;
