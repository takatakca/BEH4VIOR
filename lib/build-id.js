'use strict';
// A short fingerprint of the code that ships in the image (the same paths the Dockerfile copies).
// /healthz reports it so anyone can check, from outside, that production runs what is on main.
// No secret, no configuration and no data goes into it.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const SHIPPED = ['server.js', 'lib', 'app'];

function files(root, rel) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return [];
  if (fs.statSync(full).isFile()) return [rel];
  return fs.readdirSync(full).sort().flatMap(name => files(root, path.posix.join(rel, name)));
}

function buildId(root) {
  const h = crypto.createHash('sha256');
  for (const rel of SHIPPED.flatMap(r => files(root, r)).sort()) {
    h.update(rel + '\0');
    h.update(fs.readFileSync(path.join(root, rel)));
    h.update('\0');
  }
  return h.digest('hex').slice(0, 12);
}

module.exports = { buildId, SHIPPED };

if (require.main === module) process.stdout.write(buildId(process.argv[2] || path.join(__dirname, '..')) + '\n');
