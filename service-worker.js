const CACHE_NAME = "the-resistance-v17";

// Detecta automaticamente o caminho base (funciona com GitHub Pages e localhost)
const getBasePath = () => {
	const path = self.location.pathname;
	const match = path.match(/^\/[^\/]+\//);
	return match ? match[0] : "/";
};

const BASE_PATH = getBasePath();

const urlsToCache = [
	`${BASE_PATH}`,
	`${BASE_PATH}index.html`,
	`${BASE_PATH}setup.html`,
	`${BASE_PATH}reveal.html`,
	`${BASE_PATH}multiplayer.html`,
	`${BASE_PATH}master.html`,
	`${BASE_PATH}styles.css`,
	`${BASE_PATH}js/game.js`,
	`${BASE_PATH}js/liquid-hero.js`,
	`${BASE_PATH}js/transitions.js`,
	`${BASE_PATH}js/board.js`,
	`${BASE_PATH}js/setup.js`,
	`${BASE_PATH}js/reveal.js`,
	`${BASE_PATH}js/multiplayer.js`,
	`${BASE_PATH}images_fantasy/main-background.jpg`,
	`${BASE_PATH}images_fantasy/mission-map.jpg`,
	`${BASE_PATH}images_fantasy/token-ally.png`,
	`${BASE_PATH}images_fantasy/token-axis.png`,
	`${BASE_PATH}images_back/main-background.jpg`,
	`${BASE_PATH}images_back/mission-map.png`,
	`${BASE_PATH}images_back/token-ally.png`,
	`${BASE_PATH}images_back/token-axis.png`,
	`${BASE_PATH}icon-192.png`,
	`${BASE_PATH}icon-512.png`,
	`${BASE_PATH}icon-maskable-512.png`,
	`${BASE_PATH}apple-touch-icon.png`,
	`${BASE_PATH}favicon-32.png`,
	`${BASE_PATH}manifest.json`,
];

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => {
			return Promise.all(
				urlsToCache.map((url) =>
					cache.add(url).catch((e) => console.warn(`Cache skip ${url}:`, e))
				)
			);
		})
	);
	self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
	if (event.request.method !== "GET") return;
	event.respondWith(
		fetch(event.request)
			.then((networkResponse) => {
				if (networkResponse && networkResponse.status === 200) {
					const responseClone = networkResponse.clone();
					caches.open(CACHE_NAME).then((cache) => {
						cache.put(event.request, responseClone);
					});
				}
				return networkResponse;
			})
			.catch(() => caches.match(event.request))
	);
});

self.addEventListener("activate", (event) => {
	const cacheWhitelist = [CACHE_NAME];
	event.waitUntil(
		caches
			.keys()
			.then((cacheNames) => {
				return Promise.all(
					cacheNames.map((cacheName) => {
						if (cacheWhitelist.indexOf(cacheName) === -1) {
							return caches.delete(cacheName);
						}
					})
				);
			})
			.then(() => self.clients.claim())
	);
});
