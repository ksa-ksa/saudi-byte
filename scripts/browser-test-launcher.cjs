'use strict';

const {execFileSync, spawn} = require('node:child_process');
const {createReadStream} = require('node:fs');
const {mkdtemp, rm} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {pipeline} = require('node:stream/promises');
const {createBrotliDecompress} = require('node:zlib');
const chromium = require('@sparticuz/chromium');
const {chromium: playwright} = require('playwright-core');

async function extractLibraries(directory) {
  const archive = path.join(path.dirname(require.resolve('@sparticuz/chromium')), '../bin/al2023.tar.br');
  const tar = spawn('tar', ['-xf', '-', '-C', directory], {stdio: ['pipe', 'ignore', 'inherit']});
  const completed = new Promise((resolve, reject) => {
    tar.once('error', reject);
    tar.once('close', code => code === 0 ? resolve() : reject(new Error('Chromium library extraction failed')));
  });
  await Promise.all([pipeline(createReadStream(archive), createBrotliDecompress(), tar.stdin), completed]);
}

module.exports = async function launchBrowser() {
  const executablePath = await chromium.executablePath();
  const env = {...process.env};
  const directory = env.VERCEL === '1' ? await mkdtemp(path.join(tmpdir(), 'sb-chromium-')) : null;
  try {
    if (directory) {
      // Vercel build workers are outside the Lambda environments detected by Sparticuz.
      await extractLibraries(directory);
      env.LD_LIBRARY_PATH = [path.join(directory, 'lib'), env.LD_LIBRARY_PATH].filter(Boolean).join(':');
    }
    if (process.platform === 'linux') {
      const dependencies = execFileSync('ldd', [executablePath], {env, encoding: 'utf8'});
      const missing = dependencies.split('\n').filter(line => /=>\s+not found/.test(line));
      if (missing.length) throw new Error('Missing Chromium libraries:\n' + missing.join('\n'));
    }
    const browser = await playwright.launch({
      executablePath, env, headless: true,
      args: chromium.args.filter(arg => arg !== '--disable-web-security')
    });
    if (directory) browser.once('disconnected', () => {
      rm(directory, {recursive:true, force:true}).catch(error => console.error(error));
    });
    return browser;
  } catch (error) {
    if (directory) await rm(directory, {recursive:true, force:true});
    throw error;
  }
};
