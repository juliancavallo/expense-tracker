export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export class AuthorizationError extends Error {
  constructor(message = 'La autorización venció. Tocá «Conectar Google» y después reintentá. Tu gasto sigue acá.') {
    super(message); this.name = 'AuthorizationError';
  }
}

export function configIsReady(config) {
  return /^[\w-]+\.apps\.googleusercontent\.com$/.test(config.clientId)
    && /^AIza[\w-]+$/.test(config.apiKey) && /^\d+$/.test(config.appId);
}

const scripts = new Map();
function loadScript(src) {
  if (scripts.has(src)) return scripts.get(src);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(() => fail(), 20000);
    const fail = () => { clearTimeout(timeout); script.remove(); scripts.delete(src); reject(new Error('No pudimos cargar Google. Revisá la conexión e intentá de nuevo.')); };
    script.src = src; script.async = true;
    script.onload = () => { clearTimeout(timeout); resolve(); };
    script.onerror = fail;
    document.head.append(script);
  });
  scripts.set(src, promise);
  return promise;
}

export class GoogleConnection {
  #token = null;
  #expiresAt = 0;
  #client;
  #request;
  #ready;
  constructor(config, onChange = () => {}) { this.config = config; this.onChange = onChange; }

  initialize() {
    if (!configIsReady(this.config)) return Promise.reject(new Error('Completá config.js con los identificadores públicos de Google Cloud.'));
    if (this.#ready) return this.#ready;
    this.#ready = Promise.all([
      loadScript('https://accounts.google.com/gsi/client'),
      loadScript('https://apis.google.com/js/api.js'),
    ]).then(() => new Promise((resolve, reject) => {
      window.gapi.load('picker', { callback: resolve, onerror: () => reject(new Error('No pudimos cargar el selector de Drive.')), timeout: 20000,
        ontimeout: () => reject(new Error('Google Picker tardó demasiado. Volvé a intentar.')) });
    })).then(() => {
      this.#client = window.google.accounts.oauth2.initTokenClient({
        client_id: this.config.clientId, scope: DRIVE_SCOPE, include_granted_scopes: false,
        callback: response => {
          const request = this.#request;
          this.#request = null;
          if (!request) return;
          if (response.error || !window.google.accounts.oauth2.hasGrantedAllScopes(response, DRIVE_SCOPE)) {
            request.reject(new AuthorizationError('No se autorizó el acceso a la planilla. Podés volver a conectar Google.')); return;
          }
          this.#token = response.access_token;
          this.#expiresAt = Date.now() + Number(response.expires_in) * 1000 - 60000;
          this.onChange(true); request.resolve();
        },
        error_callback: error => {
          const request = this.#request; this.#request = null;
          request?.reject(new Error(error.type === 'popup_closed' ? 'Cerraste la ventana de Google. Tu formulario sigue intacto.' : 'Permití las ventanas emergentes de este sitio y volvé a conectar Google.'));
        },
      });
    }).catch(error => { this.#ready = null; throw error; });
    return this.#ready;
  }

  // Se llama directamente desde un clic; nunca se abre un popup desde un reintento de red.
  authorize() {
    if (!this.#client) return Promise.reject(new Error('Google todavía se está cargando. Volvé a tocar Conectar Google.'));
    if (this.#request) return this.#request.promise;
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    this.#request = { promise, resolve, reject };
    try { this.#client.requestAccessToken({ prompt: this.#token ? '' : 'select_account' }); }
    catch (error) { this.#request = null; reject(error); }
    return promise;
  }

  get authorized() { return Boolean(this.#token && Date.now() < this.#expiresAt); }
  getToken() {
    if (!this.authorized) { this.clear(); throw new AuthorizationError(); }
    return this.#token;
  }
  clear() { this.#token = null; this.#expiresAt = 0; this.onChange(false); }

  pickSpreadsheet() {
    const token = this.getToken();
    return new Promise(resolve => {
      const picker = new window.google.picker.PickerBuilder()
        .setAppId(this.config.appId).setDeveloperKey(this.config.apiKey).setOAuthToken(token)
        .setOrigin(window.location.origin).setLocale('es').setTitle('Elegí tu planilla de gastos')
        .addView(new window.google.picker.DocsView(window.google.picker.ViewId.SPREADSHEETS)
          .setMimeTypes('application/vnd.google-apps.spreadsheet').setMode(window.google.picker.DocsViewMode.LIST))
        .setCallback(data => {
          if (data.action === window.google.picker.Action.PICKED) {
            const doc = data.docs[0]; picker.dispose(); resolve({ id: doc.id, name: doc.name });
          } else if (data.action === window.google.picker.Action.CANCEL) { picker.dispose(); resolve(null); }
        }).build();
      picker.setVisible(true);
    });
  }
}
