// Busca na internet primeiro, para as atualizações chegarem; sem rede, usa a cópia guardada.
const CACHE = "financas";
const ARQUIVOS = ["./", "index.html", "estilo.css", "nucleo.js", "tela.js", "manifest.json",
    "icone-192.png", "icone-512.png"];

self.addEventListener("install", evento => {
    evento.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARQUIVOS)));
    self.skipWaiting();
});

self.addEventListener("activate", evento => {
    evento.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", evento => {
    if (evento.request.method !== "GET") return;
    evento.respondWith(
        // no-cache: sempre confere no servidor, sem usar a cópia de 10 minutos do navegador
        fetch(evento.request.url, { cache: "no-cache" })
            .then(resposta => {
                if (resposta.ok) {
                    const copia = resposta.clone();
                    caches.open(CACHE).then(cache => cache.put(evento.request, copia));
                }
                return resposta;
            })
            .catch(() => caches.match(evento.request, { ignoreSearch: true }))
    );
});
