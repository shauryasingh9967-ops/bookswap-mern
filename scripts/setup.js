// Runs after `npm install` at the project root: installs server + client deps and creates server/.env.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
for (const dir of ['server', 'client']) {
  console.log(`\n> Installing ${dir} dependencies...`);
  execSync('npm install', { cwd: path.join(root, dir), stdio: 'inherit' });
}
const env = path.join(root, 'server', '.env');
const example = path.join(root, 'server', '.env.example');
if (!fs.existsSync(env)) {
  const secret = () => require('crypto').randomBytes(32).toString('hex');
  const text = fs.readFileSync(example, 'utf8')
    .replace('change_me_access_secret_min_32_chars', secret())
    .replace('change_me_refresh_secret_min_32_chars', secret());
  fs.writeFileSync(env, text);
  console.log('\n> Created server/.env with fresh random JWT secrets (edit MONGO_URI if needed).');
}
