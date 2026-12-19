import { DatabaseSync } from 'node:sqlite';
import { rmSync } from 'node:fs';

const FILE = new URL('./app.db', import.meta.url).pathname;
const DAYS = 14;
const DAY_MS = 86_400_000;
const PLANS = ['free', 'free', 'free', 'pro', 'team'];
const SOURCES = ['google', 'twitter', 'friend', 'hn', 'newsletter'];
const NAMES = ['Ada', 'Linus', 'Grace', 'Alan', 'Margaret', 'Dennis', 'Barbara', 'Ken', 'Radia', 'Tim', 'Hedy', 'Guido', 'Sophie', 'Anders', 'Lea', 'Mitchell'];

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (list) => list[Math.floor(rand() * list.length)];

rmSync(FILE, { force: true });
const db = new DatabaseSync(FILE);
db.exec('create table users (id integer primary key, name text, email text, plan text, source text, created_at text)');
db.exec('create table events (id integer primary key, user_id integer, name text, created_at text)');

const addUser = db.prepare('insert into users (name, email, plan, source, created_at) values (?, ?, ?, ?, ?)');
const addEvent = db.prepare('insert into events (user_id, name, created_at) values (?, ?, ?)');
const now = Date.now();

for (let day = DAYS - 1; day >= 0; day--) {
  const count = 6 + Math.floor(rand() * 10) + (DAYS - day);
  for (let i = 0; i < count; i++) {
    const at = new Date(now - day * DAY_MS - Math.floor(rand() * 12 * 3_600_000)).toISOString();
    const name = pick(NAMES);
    const id = Number(addUser.run(name, `${name.toLowerCase()}${Math.floor(rand() * 900 + 100)}@example.com`, pick(PLANS), pick(SOURCES), at).lastInsertRowid);
    addEvent.run(id, 'signup', at);
  }
}
console.log('seeded', db.prepare('select count(*) as n from users').get());
