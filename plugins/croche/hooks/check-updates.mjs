import { randomUUID } from 'node:crypto';
import { accessSync, constants, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const plugin = 'plugin';
const cli = '@h1r-ai/croche-cli';
const npmPackages = [cli, '@h1r-ai/croche', '@h1r-ai/croche-react-native', '@h1r-ai/croche-image-node', '@h1r-ai/croche-tools'];
const publicPlugin = 'https://raw.githubusercontent.com/H1R-AI/croche/main/plugins/croche';
const migration08 = 'https://github.com/H1R-AI/croche/blob/main/plugins/croche/skills/croche/MIGRATION-0.7-to-0.8.md';
const releaseNotes = 'https://github.com/H1R-AI/croche/releases';
const hour = 60 * 60 * 1000;
const parseVersion = value => typeof value === 'string' && value.length <= 100
  ? /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.exec(value)
  : null;
const stable = value => {
  const version = parseVersion(value);
  return version && !version[4] ? version.slice(1, 4).join('.') : null;
};

function newer(current, latest) {
  const installed = parseVersion(current);
  if (!installed || !latest) return false;
  const available = latest.split('.');
  for (let index = 0; index < 3; index++) {
    const before = BigInt(installed[index + 1]);
    const after = BigInt(available[index]);
    if (before !== after) return before < after;
  }
  return Boolean(installed[4]);
}

function breakingJump(current, latest) {
  const [major, minor] = current.split(/[.+-]/);
  const [nextMajor, nextMinor] = latest.split('.');
  return major !== nextMajor || (major === '0' && minor !== nextMinor);
}

function outsideRange(spec, latest) {
  const range = /^([~^])(.+)$/.exec(spec ?? '');
  const minimum = stable(range?.[2]);
  if (!minimum) return false;
  const [major, minor, patch] = minimum.split('.');
  const [nextMajor, nextMinor, nextPatch] = latest.split('.');
  if (minimum !== latest && !newer(minimum, latest)) return true;
  if (major !== nextMajor) return true;
  if (range[1] === '~' || major === '0') {
    if (minor !== nextMinor) return true;
    if (range[1] === '^' && major === '0' && minor === '0') return patch !== nextPatch;
  }
  return false;
}

function jsonFile(path) {
  try {
    const stat = statSync(path);
    return stat.isFile() && stat.size <= 512_000 ? JSON.parse(readFileSync(path, 'utf8')) : null;
  } catch {
    return null;
  }
}

function* ancestors(path) {
  for (let dir = path; ; dir = dirname(dir)) {
    yield dir;
    if (dirname(dir) === dir) return;
  }
}

function metadata(path, expectedName) {
  const manifest = jsonFile(path);
  return manifest?.name === expectedName && parseVersion(manifest.version) ? manifest : null;
}

function workspaceInstalls(cwd) {
  const directories = [...ancestors(resolve(cwd))];
  const found = new Map();
  const declared = new Set();
  for (const [index, dir] of directories.entries()) {
    const manifest = jsonFile(join(dir, 'package.json'));
    for (const name of npmPackages) {
      if (declared.has(name)) continue;
      const section = ['dependencies', 'devDependencies', 'optionalDependencies'].find(key =>
        typeof manifest?.[key]?.[name] === 'string');
      if (!section) continue;
      declared.add(name);
      const spec = manifest[section][name];
      // Resolve from the declaring workspace, including its hoisted node_modules.
      const installed = directories.slice(index).map(root => metadata(join(root, 'node_modules', name, 'package.json'), name)).find(Boolean);
      if (installed) found.set(name, {
        name, current: installed.version, dir, section, spec,
        pinned: !/^(?:latest|\*|[~^](?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))$/.test(spec) || Boolean(parseVersion(installed.version)[4]),
      });
    }
  }
  return found;
}

function pathCli(path, cwd) {
  // Read the first executable's npm manifest. Do not execute any binary from a hook.
  const bins = process.platform === 'win32' ? ['croche.exe', 'croche.cmd'] : ['croche'];
  for (const dir of (path || '').split(delimiter)) {
    for (const bin of bins) {
      const executable = join(isAbsolute(dir) ? dir : resolve(cwd,dir), bin);
      try {
        accessSync(executable, constants.X_OK);
        if (!statSync(executable).isFile()) continue;
        const source = realpathSync(executable);
        const packageFiles = [...ancestors(dirname(source))].map(root => join(root, 'package.json'));
        if (bin.endsWith('.cmd')) packageFiles.unshift(
          join(dirname(executable), 'node_modules', cli, 'package.json'),
          join(dirname(executable), '..', cli, 'package.json')
        );
        const installed = packageFiles.map(file => metadata(file, cli)).find(Boolean);
        return installed && { name: cli, current: installed.version, scope: 'PATH', pinned: Boolean(parseVersion(installed.version)[4]) };
      } catch {
        // Continue PATH lookup only if this candidate could not be inspected.
      }
    }
  }
  return null;
}

const cacheName = key => key.replace(/[^a-z0-9-]/g, '_') + '.json';

function put(cache, key, value) {
  const target = join(cache, cacheName(key));
  const temp = `${target}.${randomUUID()}`;
  try {
    mkdirSync(cache, {recursive: true, mode: 0o700});
    writeFileSync(temp, JSON.stringify(value), {mode: 0o600, flag: 'wx'});
    renameSync(temp, target);
    return true;
  } catch {
    // An unusable cache never makes startup fail.
    return false;
  } finally {
    try { rmSync(temp, {force: true}); } catch {}
  }
}

function age(time, now) {
  return Number.isSafeInteger(time) && time <= now ? now - time : Infinity;
}

async function latestFor(key, host, { cache, fetcher, force, now }) {
  const source = key === plugin ? `${host}-plugin` : key;
  const record = jsonFile(join(cache, cacheName(source)));
  const known = stable(record?.latest);
  if (!force && age(record?.at, now) < (known ? hour : hour / 6)) return known;
  let latest = null;
  try {
    const url = key === plugin
      ? `${publicPlugin}/.${host}-plugin/plugin.json`
      : `https://registry.npmjs.org/${encodeURIComponent(key)}/latest`;
    const response = await fetcher(url, {redirect: 'error', signal: AbortSignal.timeout(900)});
    const data = response.ok ? await response.json() : null;
    if (data?.name === (key === plugin ? 'croche' : key)) latest = stable(data.version);
  } catch {
    // Invalid, offline or timed out means unknown, never up to date.
  }
  put(cache, source, { at: now, latest });
  return latest;
}

export async function check({host, root, cwd, env, fetcher = fetch, force = false, now = Date.now()}) {
  if (!['claude', 'codex'].includes(host)) return null;
  const manifest = metadata(join(root, `.${host}-plugin/plugin.json`), 'croche');
  if (!manifest) return null;
  const cache = cacheDir(env);
  if (env.CROCHE_UPDATE_CHECK === '0' || ['1', 'true'].includes(env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC)) {
    return { cache, updates: [], routineUpdates: [], unknown: [], disabled: true };
  }
  const installed = [
    {name: plugin, current: manifest.version},
    ...workspaceInstalls(cwd).values(),
    env.PATH ? pathCli(env.PATH, cwd) : null,
  ].filter(Boolean);
  const keys = [...new Set(installed.map(({name}) => name))];
  const latest = new Map(await Promise.all(keys.map(async key =>
    [key, await latestFor(key, host, { cache, fetcher, force, now })])));
  const updates = installed.flatMap(item => {
    const version = latest.get(item.name);
    if (!newer(item.current, version)) return [];
    const snooze = jsonFile(join(cache, cacheName(`snooze-${item.name}`)));
    if (!force && snooze?.latest === version && age(snooze.at, now) < 24 * hour) return [];
    const breaking = breakingJump(item.current, version);
    const outside = outsideRange(item.spec, version);
    const {spec, ...display} = item;
    const pinned = Boolean(item.pinned || outside);
    const guide = breaking
      ? item.current.startsWith('0.7.') && version.startsWith('0.8.') ? migration08 : releaseNotes
      : undefined;
    return [{ ...display, latest: version, breaking, outsideRange: outside, pinned, guide }];
  });
  const routineUpdates = updates.filter(item => !item.breaking && !item.pinned);
  return { cache, updates, routineUpdates, unknown: keys.filter(key => !latest.get(key)), disabled: false };
}

function cacheDir(env) {
  return join(env.XDG_CACHE_HOME || env.LOCALAPPDATA || join(homedir(), '.cache'), 'croche', 'plugin-updates');
}

function snooze(pairs, env) {
  for (const pair of pairs) {
    const [name, version, extra] = pair.split('=');
    if (extra !== undefined || ![plugin, ...npmPackages].includes(name) || stable(version) !== version || !version) return false;
  }
  return pairs.length > 0 && pairs.map(pair => {
    const [name, latest] = pair.split('=');
    return put(cacheDir(env), `snooze-${name}`, {latest, at: Date.now()});
  }).every(Boolean);
}

export function notice(host, updates) {
  const pluginCmd = host === 'claude'
    ? 'claude plugin marketplace update croche && claude plugin update croche@croche; then /reload-plugins or a fresh session'
    : 'codex plugin marketplace upgrade croche; then a fresh session';
  const lines = updates.map(update => {
    const delta = `${update.current} → ${update.latest}`;
    const target = update.name === plugin ? 'Croche plugin' : update.name;
    const scope = update.dir ? ' (project dependency)' : update.scope === 'PATH' ? ' (PATH)' : '';
    if (update.breaking) return `${target}${scope}: BREAKING upgrade ${delta}. Read ${update.guide} before separate approval.`;
    if (update.name === plugin) return `Croche plugin ${delta}. ${pluginCmd}.`;
    const pin = update.outsideRange ? ' Outside the declared range; leave it until explicitly requested.'
      : update.pinned ? ' Deliberate pin or prerelease; leave it until explicitly requested.' : '';
    return `${update.name}${scope} ${delta}.${pin}`;
  });
  const pairs = [...new Set(updates.map(({name, latest}) => `${name}=${latest}`))];
  const helper = fileURLToPath(import.meta.url);
  return [
    'Croche updates available.',
    ...lines,
    'Offer Update Croche for routine updates only, or Remind me tomorrow. Continue if declined.',
    ...(updates.some(update => update.breaking)
      ? ['Open the linked guide first. Offer a separate “Upgrade to 0.8 (breaking, read the guide)” choice for 0.8, or name the applicable target version. Never include a breaking upgrade in Update Croche.']
      : []),
    'Follow the croche-cli skill for approval and verification.',
    `Update helper path (pass as a literal argument): ${JSON.stringify(helper)}. Host: ${host}.`,
    `For Remind me tomorrow, run the helper with ${host} --snooze ${pairs.join(' ')}.`,
  ].join('\n');
}

async function main() {
  const [host, option, ...pairs] = process.argv.slice(2);
  if (!['claude', 'codex'].includes(host)) return;
  if (option === '--snooze') {
    process.stdout.write(JSON.stringify({snoozed: snooze(pairs, process.env)}) + '\n');
    return;
  }
  if (option && option !== '--check') return;
  const force = option === '--check';
  const root = fileURLToPath(new URL('../', import.meta.url));
  const result = await check({host, root, cwd: process.cwd(), env: process.env, force});
  if (!result) return;
  const { updates, routineUpdates, unknown, disabled } = result;
  if (force) {
    process.stdout.write(JSON.stringify({updates, routineUpdates, unknown, disabled}) + '\n');
  } else if (updates.length) {
    process.stdout.write(JSON.stringify({
      systemMessage: updates.some(update => update.breaking)
        ? 'A breaking Croche upgrade is available. Ask your agent to review the upgrade guide.'
        : 'Croche updates are available. Ask your agent to update Croche.',
      hookSpecificOutput: {hookEventName: 'SessionStart', additionalContext: notice(host, updates)},
    }) + '\n');
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await main().catch(() => {});
}
