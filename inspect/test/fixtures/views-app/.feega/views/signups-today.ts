import { db } from '../../lib/db.ts';

export default {
  title: 'Signups today',
  kind: 'number',
  query: async () => db().prepare("select count(*) as signups from users where date(created_at) = date('now')").all()
};
