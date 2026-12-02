export class BackendConnection {
  authorized = false;
  info = null;
  async request(path, body) {
    let response;
    try {
      response = await fetch(`/api/${path}`, { method: body === undefined ? 'GET' : 'POST',
        credentials: 'same-origin', headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(60000) });
    } catch { throw new Error('No se pudo confirmar la respuesta. Revisá la conexión y reintentá.'); }
    let result;
    try { result = await response.json(); } catch { throw new Error('Este sitio necesita el servidor de Cloudflare. Abrí la nueva URL o consultá la guía.'); }
    if (response.status === 401) this.authorized = false;
    if (!response.ok) throw new Error(result.error || 'No se pudo completar la operación.');
    return result;
  }
  async session() {
    this.info = await this.request('session');
    this.authorized = this.info.authorized;
    return this.info;
  }
  async login(credential) {
    this.info = await this.request('login', { credential });
    this.authorized = true;
    return this.info;
  }
  async clear() { await this.request('logout', {}); this.authorized = false; }
}
export class BackendStore {
  constructor(connection) { this.connection = connection; }
  connect() { return this.connection.request('connect', {}); }
  read() { return this.connection.request('data'); }
  saveMovement(pending) { return this.connection.request('movements', { sheetId: pending.sheetId, movement: pending.movement }); }
  addCategory(name) { return this.connection.request('categories', { name }); }
}
let googleScript;
export async function signInButton(container, info, callback) {
  googleScript ||= new Promise((resolve, reject) => {
    const script = document.createElement('script'); script.src = 'https://accounts.google.com/gsi/client';
    script.async = true; script.onload = resolve;
    script.onerror = () => { googleScript = null; script.remove(); reject(new Error('No se pudo cargar el inicio de sesión de Google.')); };
    document.head.append(script);
  });
  await googleScript;
  google.accounts.id.initialize({ client_id: info.clientId, nonce: info.nonce, callback, auto_select: false });
  container.replaceChildren();
  google.accounts.id.renderButton(container, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'es' });
}
