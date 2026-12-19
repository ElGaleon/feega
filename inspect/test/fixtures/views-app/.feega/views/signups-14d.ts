import { db } from '../../lib/db.ts';

export default {
  title: 'Signups last 14 days',
  kind: 'chart',
  query: async () => db().prepare("select date(created_at) as day, count(*) as signups from users where created_at >= datetime('now', '-14 days') group by day order by day").all()
};
