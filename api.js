// Everything that talks to the database
const sb = supabase.createClient(DB_URL, DB_KEY, { auth: { flowType: 'pkce' } });
const ok = async q => { const { data, error } = await q; if (error) throw new Error(/row-level security/.test(error.message) ? 'You don’t have permission to do that.' : error.message); return data; };
const every = async (t, ...order) => { // a thousand rows at a time
  let out = [], page;
  do { let q = sb.from(t).select('*'); order.forEach(o => q = q.order(o)); page = await ok(q.range(out.length, out.length + 999)); out = out.concat(page); } while (page.length === 1000);
  return out;
};
const match = (q, m) => { Object.entries(m).forEach(([k, v]) => q = q.eq(k, v)); return q; };
// A change the rules don't allow comes back as zero rows, so treat that as an error
const some = async q => { const d = await ok(q.select()); if (!d.length) throw new Error('You don’t have permission to do that.'); return d; };
const api = {
  secure: location.protocol === 'https:',
  user: async () => { const { data } = await sb.auth.getSession(); return data.session && data.session.user; },
  signIn: async () => { const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: HOME, queryParams: { prompt: 'select_account' } } }); if (error) throw error; },
  signOut: () => sb.auth.signOut({ scope: 'local' }),
  onOut: f => sb.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT') f(); }),
  load: async () => {
    const [chapters, profiles, priv, concerts, lineup, program, news, files, handbook, tasks, sync] = await Promise.all([every('chapters', 'position'), every('profiles', 'name', 'id'), every('member_private', 'id'), every('concerts', 'date', 'id'), every('lineup', 'concert_id', 'member_id'), every('program_items', 'position', 'id'), every('announcements', 'id'), every('resources', 'id'), every('handbook', 'position', 'id'), every('tasks', 'id'), every('tracker_sync', 'id')]);
    return { chapters, profiles, priv, concerts, lineup, program, news, files, handbook, tasks, sync };
  },
  ins: (t, row) => ok(sb.from(t).insert(row)),
  put: (t, row) => ok(sb.from(t).upsert(row)),
  upd: (t, m, row) => some(match(sb.from(t).update(row), m)),
  del: (t, m) => some(match(sb.from(t).delete(), m)),
  upload: async f => { const path = crypto.randomUUID() + '/' + f.name.normalize('NFKD').replace(/[^\w.-]+/g, '-').slice(-80); await ok(sb.storage.from('files').upload(path, f)); return path; },
  unload: path => ok(sb.storage.from('files').remove([path])),
  open: async path => (await ok(sb.storage.from('files').createSignedUrl(path, 300))).signedUrl,
  leave: () => ok(sb.rpc('delete_my_account'))
};
