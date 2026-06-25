const express = require('express');
const session = require('express-session');
const path = require('path');
const config = require('../config');
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');

function startWebServer(client) {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(
    session({
      secret: config.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 86400000 },
    })
  );

  app.set('views', path.join(__dirname, 'views'));
  app.set('view engine', 'html');
  app.engine('html', (filePath, options, cb) => {
    const fs = require('fs');
    fs.readFile(filePath, 'utf8', (err, content) => {
      if (err) return cb(err);
      cb(null, content);
    });
  });

  app.locals.client = client;

  app.use('/auth', authRoutes);
  app.use('/dashboard', dashboardRoutes);

  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
  });

  app.listen(config.PORT, () => {
    console.log(`[Web] Dashboard läuft auf Port ${config.PORT}`);
  });
}

module.exports = { startWebServer };
