const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'change_this_secret';

app.use(cors());
app.use(bodyParser.json());

// Simple file DB
const dbFile = path.join(__dirname, 'data', 'mindshift.db');
const db = new sqlite3.Database(dbFile);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, password TEXT, created_at INTEGER)`);
  db.run(`CREATE TABLE IF NOT EXISTS diary (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, title TEXT, meta TEXT, ts INTEGER)`);
  db.run(`CREATE TABLE IF NOT EXISTS logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, meta TEXT, ts INTEGER)`);
});

// Auth endpoints (very basic: demo only)
app.post('/signup', (req, res)=>{
  const {email, password} = req.body;
  if(!email || !password) return res.status(400).json({error:'missing'});
  const ts = Date.now();
  db.run(`INSERT INTO users (email,password,created_at) VALUES (?,?,?)`, [email, password, ts], function(err){
    if(err) return res.status(400).json({error: err.message});
    const user = { id: this.lastID, email };
    const token = jwt.sign(user, SECRET, { expiresIn: '7d' });
    res.json({ user, token });
  });
});

app.post('/login', (req,res)=>{
  const {email,password} = req.body;
  db.get(`SELECT id,email,password FROM users WHERE email = ?`, [email], (err,row)=>{
    if(err) return res.status(500).json({error:err.message});
    if(!row || row.password !== password) return res.status(401).json({error:'invalid_credentials'});
    const user = { id: row.id, email: row.email };
    const token = jwt.sign(user, SECRET, { expiresIn:'7d' });
    res.json({ user, token });
  });
});

// Middleware
function auth(req,res,next){
  const h = req.headers.authorization;
  if(!h) return res.status(401).json({error:'no_auth'});
  const token = h.split(' ')[1];
  try{
    const user = jwt.verify(token, SECRET);
    req.user = user; next();
  }catch(e){ return res.status(401).json({error:'invalid_token'}); }
}

// Diary endpoints
app.post('/diary', auth, (req,res)=>{
  const {title, meta, ts} = req.body;
  db.run(`INSERT INTO diary (user_id,title,meta,ts) VALUES (?,?,?,?)`, [req.user.id, title, meta, ts || Date.now()], function(err){
    if(err) return res.status(500).json({error:err.message});
    res.json({ id: this.lastID });
  });
});

app.get('/diary', auth, (req,res)=>{
  db.all(`SELECT id,title,meta,ts FROM diary WHERE user_id = ? ORDER BY ts DESC LIMIT 200`, [req.user.id], (err,rows)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(rows);
  });
});

// Public logs (optional)
app.post('/logs', (req,res)=>{
  const {feeling, energy, stress, situation, ts} = req.body;
  db.run(`INSERT INTO logs (user_id, meta, ts) VALUES (?,?,?)`, [null, JSON.stringify({feeling,energy,stress,situation}), ts || Date.now()], function(err){
    if(err) return res.status(500).json({error:err.message});
    res.json({ id: this.lastID });
  });
});

// Health
app.get('/health', (req,res)=>res.json({status:'ok', ts: Date.now()}));

// Serve static frontend if deployed in same server
app.use(express.static(path.join(__dirname, 'frontend')));

app.listen(PORT, ()=> console.log('MindShift API running on',PORT));
