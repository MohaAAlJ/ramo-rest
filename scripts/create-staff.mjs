// Creates a staff account. Run by the project owner only:
//   node scripts/create-staff.mjs <username> <owner|admin|server>
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY in the environment. See infra/README.md.
import { createClient } from '@supabase/supabase-js';

const ROLES = ['owner', 'admin', 'server'];

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

/** Reads a line from the terminal without showing it. */
const askHidden = (label) =>
  new Promise((resolve) => {
    const { stdin, stdout } = process;
    let value = '';
    const finish = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const onData = (chunk) => {
      if (chunk.startsWith('\u001b')) return; // arrow and function keys
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          finish();
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          finish();
          fail('Cancelled. No account was created.');
        }
        if (char === '\b' || char === '\u007f') value = [...value].slice(0, -1).join('');
        else if (char >= ' ') value += char;
      }
    };
    stdout.write(label);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.on('data', onData);
    stdin.resume();
  });

const username = (process.argv[2] ?? '').trim().toLowerCase();
const role = process.argv[3];
if (process.argv.length !== 4 || !ROLES.includes(role)) {
  fail('Usage: node scripts/create-staff.mjs <username> <owner|admin|server>');
}
if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(username)) {
  fail('The username must be 2 to 40 characters: English letters, digits, "-" or "_".');
}

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) fail('Set SUPABASE_URL and SUPABASE_SECRET_KEY first. See infra/README.md.');
if (key.startsWith('sb_publishable_')) fail('SUPABASE_SECRET_KEY holds the publishable key. Use the secret key.');
if (!process.stdin.isTTY) fail('Run this in an interactive terminal so the password can be typed privately.');

const password = await askHidden('Password (at least 8 characters, hidden): ');
if (password.length < 8) fail('The password must have at least 8 characters.');
if (Buffer.byteLength(password) > 72) fail('The password is too long (72 bytes at most).');
if ((await askHidden('Repeat the password: ')) !== password) fail('The passwords do not match.');

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const { data, error } = await supabase.auth.admin.createUser({
  email: `${username}@staff.roma.example`,
  password,
  email_confirm: true,
});
if (error?.code === 'email_exists') {
  fail(`"${username}" already exists. Nothing was changed. Pick another username, or have an owner change that account's role.`);
}
if (error) fail(`Could not create the account: ${error.message}`);

const { data: updated, error: roleError } = await supabase
  .from('profiles')
  .update({ role })
  .eq('id', data.user.id)
  .select('id');

if (roleError || updated.length !== 1) {
  // Remove the account made a moment ago so the command can simply be run again.
  const { error: undoError } = await supabase.auth.admin.deleteUser(data.user.id);
  console.error(`Could not set the role: ${roleError?.message ?? 'the account has no profile row'}`);
  if (roleError?.code === '42501') {
    console.error('The database needs: grant select, update on public.profiles to service_role;');
  }
  fail(
    undoError
      ? `The account "${username}" was left without staff access. Delete it under Authentication > Users, then try again.`
      : 'The new account was removed again. Fix the problem above and run the command once more.',
  );
}

console.log(`Created "${username}" with role "${role}". They can sign in with that username.`);
