const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { link, readFile, unlink, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { promisify } = require('node:util');

const deriveKey = promisify(scrypt);
const settingsPath = '/portfolio-password';
const digest = value => createHash('sha256').update(value).digest();

function render(response, status, title, body, head = false) {
  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"
  }).end(head ? undefined : `<!doctype html>
<html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#faf7ff;color:#36254c;font:1rem/1.65 system-ui,sans-serif}
  main{box-sizing:border-box;width:min(34rem,calc(100% - 2rem));padding:clamp(1rem,5vw,2rem);background:white;border:1px solid #ddd3ec;border-radius:1.25rem}
  label{display:block;margin-block:1rem}
  input{display:block;box-sizing:border-box;width:100%;padding:.55rem;border:1px solid #897a98;border-radius:.4rem;font:inherit}
  button{padding:.6rem 1rem;border:0;border-radius:2rem;background:#593980;color:white;font:inherit;cursor:pointer}
  a{color:#593980}
</style>
<main><h1>${title}</h1>${body}</main></html>`);
}

function passwordForm(response, phase, error = '', head = false) {
  const title = phase === 'temporary' ? 'パスワードを登録' : 'パスワードを再設定';
  const note = phase === 'temporary'
    ? 'ポートフォリオの閲覧に使うパスワードを登録してください。登録後に一度だけ再設定できます。'
    : '再設定できるのは一度だけです。保存すると、現在のパスワードは使えなくなります。';
  render(response, error ? 400 : 200, title, `
  <p>${note}</p>
  ${error ? `<p role="alert">${error}</p>` : ''}
  <form method="post" action="${settingsPath}">
    <label>新しいパスワード
      <input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required>
    </label>
    <label>新しいパスワード（確認）
      <input name="confirmation" type="password" autocomplete="new-password" minlength="8" maxlength="128" required>
    </label>
    <button type="submit">${phase === 'temporary' ? '登録する' : '再設定する'}</button>
  </form>
  <p>8〜128文字で入力してください。</p>`, head);
}

async function readState(file) {
  try {
    const { salt, key } = JSON.parse(await readFile(file, 'utf8'));
    if (!/^[a-f\d]{32}$/.test(salt) || !/^[a-f\d]{64}$/.test(key)) {
      throw new Error('The password record is invalid.');
    }
    return { salt, key };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function publishOnce(file, password) {
  const salt = randomBytes(16).toString('hex');
  const key = (await deriveKey(password, salt, 32)).toString('hex');
  const temp = file + '.' + randomBytes(12).toString('hex') + '.tmp';
  try {
    await writeFile(temp, JSON.stringify({ salt, key }), { flag: 'wx', mode: 0o600 });
    await link(temp, file);
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return false;
  } finally {
    await unlink(temp).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}

function credentials(request) {
  const match = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(request.headers.authorization || '');
  if (!match) return null;
  const decoded = Buffer.from(match[1], 'base64').toString('utf8');
  return decoded.startsWith('portfolio:') ? decoded.slice('portfolio:'.length) : null;
}

function createPasswordAccess(root, temporaryPassword) {
  const registeredFile = path.join(root, '.private', 'portfolio-password-registered.json');
  const resetFile = path.join(root, '.private', 'portfolio-password-reset.json');
  const temporaryKey = temporaryPassword ? digest(temporaryPassword) : null;

  async function authorize(request, response) {
    response.setHeader('Cache-Control', 'private, no-store');
    const reset = await readState(resetFile);
    const registered = reset ? null : await readState(registeredFile);
    const record = reset || registered;
    if (!record && !temporaryKey) {
      render(response, 503, 'パスワードの設定が必要です', '<p>サーバー起動時に仮パスワードを設定してください。</p>', request.method === 'HEAD');
      return null;
    }
    const password = credentials(request);
    const allowed = password !== null && (record
      ? timingSafeEqual(await deriveKey(password, record.salt, 32), Buffer.from(record.key, 'hex'))
      : timingSafeEqual(digest(password), temporaryKey));
    if (!allowed) {
      response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Portfolio", charset="UTF-8"' }).end();
      return null;
    }
    return reset ? 'reset' : registered ? 'registered' : 'temporary';
  }

  async function settings(request, response) {
    const phase = await authorize(request, response);
    if (!phase) return;
    if (phase === 'reset') {
      render(response, request.method === 'POST' ? 409 : 200, '再設定済み',
        '<p>一度限りのパスワード再設定は完了しています。</p><a href="/">ポートフォリオに戻る</a>',
        request.method === 'HEAD');
      return;
    }
    if (request.method !== 'POST') {
      passwordForm(response, phase, '', request.method === 'HEAD');
      return;
    }
    if (request.headers.origin !== 'http://' + request.headers.host ||
        request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') {
      response.writeHead(403).end();
      return;
    }
    let length = 0;
    const chunks = [];
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      length += chunk.length;
      if (length > 4096) {
        response.writeHead(413, { Connection: 'close' }).end();
        return;
      }
      chunks.push(chunk);
    }
    const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
    const password = form.get('password') ?? '';
    if (password.length < 8 || password.length > 128 || password !== form.get('confirmation')) {
      passwordForm(response, phase, '8〜128文字の同じパスワードを両方に入力してください。');
      return;
    }
    if (password === credentials(request) || (temporaryKey && timingSafeEqual(digest(password), temporaryKey))) {
      passwordForm(response, phase, '現在のパスワードや仮パスワードとは異なるパスワードを入力してください。');
      return;
    }
    const saved = await publishOnce(phase === 'temporary' ? registeredFile : resetFile, password);
    if (!saved) {
      render(response, 409, 'パスワードは設定済みです', '<a href="/">ポートフォリオに戻る</a>');
      return;
    }
    render(response, 200, phase === 'temporary' ? '登録しました' : '再設定しました',
      '<p>次の認証画面で、新しいパスワードを入力してください。</p><a href="/">ポートフォリオを開く</a>');
  }

  return { authorize, settings };
}

module.exports = { createPasswordAccess, settingsPath };
