const express = require('express')
const app = express()
const cors = require('cors')
const crypto = require('crypto')
require('dotenv').config()

app.use(cors())
app.use(express.static('public'))
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const users = [];
const exercises = [];

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

app.post('/api/users', (req, res) => {
  const username = req.body.username;
  const newUser = {
    username: username,
    _id: crypto.randomBytes(16).toString('hex')
  };
  users.push(newUser);
  res.json(newUser);
});

app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users/:_id/exercises', (req, res) => {
  const user = users.find(u => u._id === req.params._id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const description = req.body.description;
  const duration = parseInt(req.body.duration);
  const parsedDate = req.body.date ? new Date(req.body.date) : new Date(); 
  const dateStr = Number.isNaN(parsedDate.getTime()) ? new Date().toDateString() : parsedDate.toDateString();
  const exerciseRecord = {
    _id: user._id,
    username: user.username,
    description: description,
    duration: duration,
    date: dateStr
  };

  exercises.push({
    userId: user._id,
    description: description,
    duration: duration,
    date: dateStr,
    rawDate: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate
  });

  res.json(exerciseRecord);
});

app.get('/api/users/:_id/logs', (req, res) => {
  const user = users.find(u => u._id === req.params._id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  let userExercises = exercises
    .filter(e => e.userId === user._id)
    .map(e => ({
      description: e.description,
      duration: e.duration,
      date: e.date
    }));

  const from = req.query.from ? new Date(req.query.from) : null;
  const to = req.query.to ? new Date(req.query.to) : null;
  const limit = req.query.limit ? parseInt(req.query.limit) : null;

  if (from && !Number.isNaN(from.getTime())) {
    userExercises = userExercises.filter((e, index) => exercises
      .filter(ex => ex.userId === user._id)[index].rawDate >= from);
  }
  if (to && !Number.isNaN(to.getTime())) {
    userExercises = userExercises.filter((e, index) => exercises
      .filter(ex => ex.userId === user._id)[index].rawDate <= to);
  }
  if (limit && limit > 0) {
    userExercises = userExercises.slice(0, limit);
  }

  res.json({
    username: user.username,
    count: userExercises.length,
    _id: user._id,
    log: userExercises
  });
});

app.get('/api/users/:_id/logs', (req, res) => {
  const user = users.find((u) => u._id === req.params._id);
  if (!user) {
    return res.json({ error: 'User not found' });
  }

  let userLogs = exercises.filter((e) => e.userId === user._id);

  if (req.query.from) {
    const fromDate = new Date(req.query.from);
    if (!isNaN(fromDate.getTime())) {
      userLogs = userLogs.filter((e) => e.rawDate >= fromDate);
    }
  }

  if (req.query.to) {
    const toDate = new Date(req.query.to);
    if (!isNaN(toDate.getTime())) {
      userLogs = userLogs.filter((e) => e.rawDate <= toDate);
    }
  }

  if (req.query.limit) {
    const limitNum = Number(req.query.limit);
    if (!isNaN(limitNum) && limitNum >= 0) {
      userLogs = userLogs.slice(0, limitNum);
    }
  }

  res.json({
    username: user.username,
    count: userLogs.length,
    _id: user._id,
    log: userLogs.map((item) => ({
      description: item.description,
      duration: item.duration,
      date: item.date
    }))
  });
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
