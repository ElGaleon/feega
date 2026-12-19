import { db } from '../../lib/db.ts';

export default {
  title: 'Latest signups',
  kind: 'table',
  query: async () => db().prepare('select name, email, plan, source, created_at as signed_up from users order by created_at desc limit 12').all()
};
