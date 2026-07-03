import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const envPath = path.join(root, '.env');
const xmlPath = path.join(root, 'android/app/src/main/res/xml/network_security_config.xml');

function parseEnv(filePath) {
  const env = {};
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function extractHost(url) {
  try {
    const { hostname } = new URL(url);
    return hostname;
  } catch {
    return null;
  }
}

const env = parseEnv(envPath);
const apiUrl = env['VITE_PUBLIC_API_URL'] || 'http://localhost:3000/api/v1';
const cableUrl = env['VITE_PUBLIC_CABLE_URL'] || 'ws://localhost:3000/cable';

const apiHost = extractHost(apiUrl);
const cableHost = extractHost(cableUrl);

if (!apiHost) {
  console.error(`[update-android-network-config] Could not extract host from VITE_PUBLIC_API_URL: ${apiUrl}`);
  process.exit(1);
}

const hosts = new Set([apiHost, cableHost].filter(Boolean));

let xml = fs.readFileSync(xmlPath, 'utf-8');

for (const host of hosts) {
  const entry = `  <domain-config cleartextTrafficPermitted="true">\n    <domain includeSubdomains="true">${host}</domain>\n  </domain-config>`;
  if (!xml.includes(`>${host}<`)) {
    xml = xml.replace(
      '</network-security-config>',
      `${entry}\n</network-security-config>`
    );
  }
}

fs.writeFileSync(xmlPath, xml, 'utf-8');
console.log(`[update-android-network-config] Updated network_security_config.xml with hosts: ${[...hosts].join(', ')}`);
