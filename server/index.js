// Solo sirve de puente interno. La API tiene su repositorio y Worker propios.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return env.API.fetch(request);
    return env.ASSETS.fetch(request);
  },
};
