/**
 * TransitionFX - Contextual, theme-adaptive animated loading & transition engine
 * Adapts automatically between 'fantasy' (Fantasia RPG) and 'classic' (Clássico Militar).
 *
 * Pacing profile:
 * - App Boot ("Agentic Build") & Game Start: Cinematic (~2.1s - 2.3s, tap-to-skip)
 * - In-Game Climax (Mission Tally, Desertor Flip): Agile & snappy (~1.05s)
 * - Theme Switch: Lightweight & swift (~0.58s)
 * - Multiplayer Connect: Live progress until connected/error
 */
(function () {
	const BOOT_SESSION_KEY = "resistanceBootPlayed_v1";

	function getTheme() {
		if (window.GameManager && typeof window.GameManager.getTheme === "function") {
			return window.GameManager.getTheme();
		}
		return localStorage.getItem("resistanceTheme") || "fantasy";
	}

	function prefersReducedMotion() {
		return (
			window.matchMedia &&
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		);
	}

	function ensureOverlay() {
		let overlay = document.getElementById("resistanceTransitionOverlay");
		if (!overlay) {
			overlay = document.createElement("div");
			overlay.id = "resistanceTransitionOverlay";
			overlay.className = "tx-overlay hidden";
			overlay.setAttribute("role", "status");
			overlay.setAttribute("aria-live", "polite");
			document.body.appendChild(overlay);
		}
		return overlay;
	}

	function buildAgenticSvg(theme) {
		if (theme === "classic") {
			// Tactical Radar & Agentic Node Graph
			return `
				<svg class="tx-agentic-svg" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
					<circle class="tx-ring-outer" cx="90" cy="90" r="76" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.45"/>
					<circle class="tx-ring-mid" cx="90" cy="90" r="52" stroke="currentColor" stroke-width="1.2" opacity="0.35"/>
					<circle cx="90" cy="90" r="24" stroke="currentColor" stroke-width="1.2" opacity="0.3"/>
					<g class="tx-radar-sweep">
						<path d="M90 90 L90 14 A76 76 0 0 1 155 52 Z" fill="url(#txRadarGrad)" opacity="0.45"/>
						<line x1="90" y1="90" x2="90" y2="14" stroke="#4da3cb" stroke-width="2" stroke-linecap="round"/>
					</g>
					<!-- Agentic network links -->
					<path class="tx-link tx-link-1" d="M90 38 L138 66 L124 128 L56 128 L42 66 Z" stroke="#e2c77d" stroke-width="1.6" stroke-linejoin="round"/>
					<path class="tx-link tx-link-2" d="M90 38 L124 128 M138 66 L56 128 M42 66 L138 66" stroke="#4da3cb" stroke-width="1.2" opacity="0.8"/>
					<!-- Nodes -->
					<circle class="tx-node tx-node-1" cx="90" cy="38" r="5" fill="#e2c77d"/>
					<circle class="tx-node tx-node-2" cx="138" cy="66" r="5" fill="#4da3cb"/>
					<circle class="tx-node tx-node-3" cx="124" cy="128" r="5" fill="#d94a3f"/>
					<circle class="tx-node tx-node-4" cx="56" cy="128" r="5" fill="#4da3cb"/>
					<circle class="tx-node tx-node-5" cx="42" cy="66" r="5" fill="#e2c77d"/>
					<circle class="tx-core-pulse" cx="90" cy="90" r="8" fill="#e2c77d"/>
					<defs>
						<radialGradient id="txRadarGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(90 90) rotate(90) scale(76)">
							<stop stop-color="#4da3cb" stop-opacity="0.7"/>
							<stop offset="1" stop-color="#4da3cb" stop-opacity="0"/>
						</radialGradient>
					</defs>
				</svg>
			`;
		}

		// Fantasy Arcane Constellation & Crest Build
		return `
			<svg class="tx-agentic-svg" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
				<circle class="tx-ring-outer" cx="90" cy="90" r="76" stroke="#e2c77d" stroke-width="1.5" stroke-dasharray="10 6" opacity="0.6"/>
				<circle class="tx-ring-mid" cx="90" cy="90" r="58" stroke="#60a5fa" stroke-width="1.2" stroke-dasharray="3 5" opacity="0.5"/>
				<!-- Arcane Hexagram / Star Build -->
				<path class="tx-link tx-link-1" d="M90 24 L147 122 L33 122 Z" stroke="#e2c77d" stroke-width="1.8" stroke-linejoin="round"/>
				<path class="tx-link tx-link-2" d="M90 156 L33 58 L147 58 Z" stroke="#60a5fa" stroke-width="1.5" stroke-linejoin="round"/>
				<!-- Runic Nodes -->
				<circle class="tx-node tx-node-1" cx="90" cy="24" r="5.5" fill="#fde68a"/>
				<circle class="tx-node tx-node-2" cx="147" cy="58" r="5" fill="#60a5fa"/>
				<circle class="tx-node tx-node-3" cx="147" cy="122" r="5.5" fill="#e2c77d"/>
				<circle class="tx-node tx-node-4" cx="90" cy="156" r="5" fill="#f87171"/>
				<circle class="tx-node tx-node-5" cx="33" cy="122" r="5.5" fill="#e2c77d"/>
				<circle class="tx-node tx-node-6" cx="33" cy="58" r="5" fill="#60a5fa"/>
				<!-- Center Crest Diamond -->
				<polygon class="tx-core-pulse" points="90,68 108,90 90,112 72,90" fill="url(#txFantasyGem)" stroke="#fde68a" stroke-width="1.5"/>
				<defs>
					<linearGradient id="txFantasyGem" x1="72" y1="68" x2="108" y2="112" gradientUnits="userSpaceOnUse">
						<stop stop-color="#fde68a"/>
						<stop offset="0.5" stop-color="#60a5fa"/>
						<stop offset="1" stop-color="#c9a654"/>
					</linearGradient>
				</defs>
			</svg>
		`;
	}

	const TransitionFX = {
		_timers: [],
		_activeFinish: null,
		_isShowing: false,

		_clearTimers() {
			this._timers.forEach((t) => clearTimeout(t));
			this._timers = [];
		},

		_schedule(fn, ms) {
			const id = setTimeout(fn, ms);
			this._timers.push(id);
			return id;
		},

		hide(immediate = false) {
			this._clearTimers();
			this._activeFinish = null;
			this._isShowing = false;
			const overlay = document.getElementById("resistanceTransitionOverlay");
			if (!overlay) return;

			if (immediate) {
				overlay.className = "tx-overlay hidden";
				overlay.innerHTML = "";
				return;
			}

			overlay.classList.remove("tx-visible");
			overlay.classList.add("tx-leaving");
			this._schedule(() => {
				overlay.className = "tx-overlay hidden";
				overlay.innerHTML = "";
			}, 260);
		},

		/**
		 * 1. App Boot ("Agentic Build") - Cinematic (~2.3s), once per session
		 */
		playAppBoot(force = false) {
			if (prefersReducedMotion()) return;
			if (!force && sessionStorage.getItem(BOOT_SESSION_KEY)) return;
			sessionStorage.setItem(BOOT_SESSION_KEY, "1");

			const theme = getTheme();
			const isClassic = theme === "classic";
			const steps = isClassic
				? [
						"Inicializando protocolo de operações...",
						"Mapeando agentes e canais criptografados...",
						"Quartel General pronto — OPERAÇÃO ATIVA",
				  ]
				: [
						"Despertando os Guardiões da Luz...",
						"Forjando o Mapa das 5 Missões...",
						"Reino preparado — Que comece a lenda!",
				  ];

			const badge = isClassic ? "AGENTIC BUILD // PROTOCOLO v13" : "CRÔNICA ARCANA // BUILD v13";
			const title = "THE RESISTANCE";
			const subtitle = isClassic
				? "Montando Central de Comando Tático"
				: "Invocando o Reino de Fantasia";

			this._playCinematicSequence({
				theme,
				variant: "tx-mode-boot",
				duration: 2300,
				skippable: true,
				html: `
					<div class="tx-stage tx-boot-stage">
						<div class="tx-particles" aria-hidden="true">
							<span></span><span></span><span></span><span></span><span></span><span></span>
						</div>
						<div class="tx-badge">${badge}</div>
						<div class="tx-visual-box">${buildAgenticSvg(theme)}</div>
						<h2 class="tx-title">${title}</h2>
						<p class="tx-subtitle">${subtitle}</p>
						<div class="tx-build-log">
							<div class="tx-log-line" data-step="0"><span class="tx-log-icon">▸</span> ${steps[0]}</div>
							<div class="tx-log-line" data-step="1"><span class="tx-log-icon">▸</span> ${steps[1]}</div>
							<div class="tx-log-line tx-log-final" data-step="2"><span class="tx-log-icon">✓</span> ${steps[2]}</div>
						</div>
						<div class="tx-progress-track"><div class="tx-progress-fill" style="animation-duration: 2.15s;"></div></div>
						<div class="tx-skip-hint">Toque em qualquer lugar para pular</div>
					</div>
				`,
				stepTimings: [120, 820, 1520],
			});
		},

		/**
		 * 2. Game Start / Role Deal Transition - Cinematic (~2.1s, tap-to-skip)
		 */
		playGameStart({ playerCount = 5, mode = "single", onComplete = null } = {}) {
			if (prefersReducedMotion()) {
				if (onComplete) onComplete();
				return;
			}

			const theme = getTheme();
			const isClassic = theme === "classic";
			const steps = isClassic
				? [
						`Embaralhando ${playerCount} agentes da operação...`,
						"Infiltrando espiões e distribuindo inteligência...",
						"Selando dossiês confidenciais!",
				  ]
				: [
						`Convocando ${playerCount} heróis para a jornada...`,
						"Ocultando as Sombras entre os Guardiões...",
						"Selando os destinos da partida!",
				  ];

			const badge =
				mode === "multiplayer"
					? isClassic
						? "TRANSMISSÃO MULTIPLAYER"
						: "CONVOCAÇÃO DOS REINOS"
					: isClassic
					? "INICIANDO OPERAÇÃO"
					: "NOVA JORNADA";

			const title = isClassic ? "DISTRIBUINDO IDENTIDADES" : "TECENDO OS DESTINOS";

			this._playCinematicSequence({
				theme,
				variant: "tx-mode-gamestart",
				duration: 2100,
				skippable: true,
				onComplete,
				html: `
					<div class="tx-stage tx-deal-stage">
						<div class="tx-badge">${badge}</div>
						<div class="tx-cards-deck" aria-hidden="true">
							<div class="tx-mini-card tx-card-1"><span>${isClassic ? "🎖️" : "🛡️"}</span></div>
							<div class="tx-mini-card tx-card-2"><span>${isClassic ? "🕵️" : "🐉"}</span></div>
							<div class="tx-mini-card tx-card-3"><span>${isClassic ? "🔒" : "✦"}</span></div>
						</div>
						<h2 class="tx-title">${title}</h2>
						<div class="tx-build-log">
							<div class="tx-log-line" data-step="0"><span class="tx-log-icon">▸</span> ${steps[0]}</div>
							<div class="tx-log-line" data-step="1"><span class="tx-log-icon">▸</span> ${steps[1]}</div>
							<div class="tx-log-line tx-log-final" data-step="2"><span class="tx-log-icon">✓</span> ${steps[2]}</div>
						</div>
						<div class="tx-progress-track"><div class="tx-progress-fill" style="animation-duration: 1.95s;"></div></div>
						<div class="tx-skip-hint">Toque para pular</div>
					</div>
				`,
				stepTimings: [100, 750, 1400],
			});
		},

		/**
		 * 3. Multiplayer Live Connection Loader (stays open until hide() is called)
		 */
		showConnecting(titleText, subtitleText) {
			this._clearTimers();
			this._activeFinish = null;
			this._isShowing = true;

			const theme = getTheme();
			const isClassic = theme === "classic";
			const overlay = ensureOverlay();

			const title =
				titleText ||
				(isClassic ? "ESTABELECENDO CANAL" : "ABRINDO PORTAL ARCANA");
			const subtitle =
				subtitleText ||
				(isClassic
					? "Sincronizando frequência criptografada..."
					: "Conectando os jogadores ao reino...");

			overlay.className = `tx-overlay tx-theme-${theme} tx-mode-connect`;
			overlay.innerHTML = `
				<div class="tx-stage tx-connect-stage">
					<div class="tx-portal-loader" aria-hidden="true">
						<span class="tx-portal-ring r1"></span>
						<span class="tx-portal-ring r2"></span>
						<span class="tx-portal-ring r3"></span>
						<span class="tx-portal-core">${isClassic ? "📡" : "✨"}</span>
					</div>
					<h2 class="tx-title">${title}</h2>
					<p class="tx-subtitle" id="txConnectSubtitle">${subtitle}</p>
				</div>
			`;

			requestAnimationFrame(() => {
				overlay.classList.add("tx-visible");
			});
		},

		updateConnecting(subtitleText) {
			const el = document.getElementById("txConnectSubtitle");
			if (el) el.textContent = subtitleText;
		},

		/**
		 * 4. Mission Tally Suspense - Fast & Agile (~1.05s)
		 */
		playMissionTally({ roundNumber = 1, onComplete = null } = {}) {
			if (prefersReducedMotion()) {
				if (onComplete) onComplete();
				return;
			}

			const theme = getTheme();
			const isClassic = theme === "classic";
			const title = isClassic
				? `APURANDO MISSÃO ${roundNumber}`
				: `ORÁCULO DA MISSÃO ${roundNumber}`;
			const subtitle = isClassic
				? "Decodificando votos secretos..."
				: "Revelando o veredito da luz e das sombras...";

			this._playCinematicSequence({
				theme,
				variant: "tx-mode-tally",
				duration: 1050,
				skippable: false,
				onComplete,
				html: `
					<div class="tx-stage tx-compact-stage">
						<div class="tx-tally-duel" aria-hidden="true">
							<div class="tx-duel-orb orb-ally">${isClassic ? "🛡️" : "⚔️"}</div>
							<div class="tx-duel-spark"></div>
							<div class="tx-duel-orb orb-spy">${isClassic ? "🗡️" : "🐉"}</div>
						</div>
						<h2 class="tx-title">${title}</h2>
						<p class="tx-subtitle">${subtitle}</p>
						<div class="tx-progress-track tx-progress-fast"><div class="tx-progress-fill" style="animation-duration: 0.95s;"></div></div>
					</div>
				`,
			});
		},

		/**
		 * 5. Desertor Loyalty Card Flip - Fast & Agile (~1.05s)
		 */
		playDesertorFlip({ onComplete = null } = {}) {
			if (prefersReducedMotion()) {
				if (onComplete) onComplete();
				return;
			}

			const theme = getTheme();
			const isClassic = theme === "classic";
			const title = isClassic ? "BARALHO DO DESERTOR" : "AMPULHETA DO DESTINO";
			const subtitle = isClassic
				? "Verificando possível troca de lealdade..."
				: "O destino decide se as lealdades se invertem...";

			this._playCinematicSequence({
				theme,
				variant: "tx-mode-desertor",
				duration: 1050,
				skippable: false,
				onComplete,
				html: `
					<div class="tx-stage tx-compact-stage">
						<div class="tx-flip-card-wrap" aria-hidden="true">
							<div class="tx-flip-card">
								<div class="tx-flip-face tx-flip-front">🛡️</div>
								<div class="tx-flip-face tx-flip-back">🗡️</div>
							</div>
						</div>
						<h2 class="tx-title">${title}</h2>
						<p class="tx-subtitle">${subtitle}</p>
					</div>
				`,
			});
		},

		/**
		 * 6. Theme Switch Transition - Lightweight & Swift (~0.56s)
		 */
		playThemeSwitch(targetTheme, applyThemeFn) {
			if (prefersReducedMotion()) {
				if (applyThemeFn) applyThemeFn();
				return;
			}

			this._clearTimers();
			this._activeFinish = null;
			this._isShowing = true;

			const isClassic = targetTheme === "classic";
			const overlay = ensureOverlay();
			overlay.className = `tx-overlay tx-theme-${targetTheme} tx-mode-themeswitch`;
			overlay.innerHTML = `
				<div class="tx-stage tx-swift-stage">
					<div class="tx-theme-burst">${isClassic ? "🎖️" : "🐉"}</div>
					<div class="tx-swift-label">
						${isClassic ? "MODO CLÁSSICO MILITAR" : "REINO FANTASIA RPG"}
					</div>
				</div>
			`;

			requestAnimationFrame(() => {
				overlay.classList.add("tx-visible");
			});

			// Apply the actual theme right at peak opacity so there is zero flicker
			this._schedule(() => {
				if (applyThemeFn) applyThemeFn();
			}, 210);

			this._schedule(() => {
				this.hide();
			}, 460);
		},

		/**
		 * Internal runner for timed sequences with optional step reveals & tap-to-skip
		 */
		_playCinematicSequence({
			theme,
			variant,
			duration,
			skippable = false,
			onComplete = null,
			html = "",
			stepTimings = [],
		}) {
			if (prefersReducedMotion()) {
				if (onComplete) onComplete();
				return;
			}

			this._clearTimers();
			this._isShowing = true;

			const overlay = ensureOverlay();
			overlay.className = `tx-overlay tx-theme-${theme} ${variant}`;
			overlay.innerHTML = html;

			let finished = false;
			const finish = () => {
				if (finished) return;
				finished = true;
				overlay.onclick = null;
				this.hide();
				if (onComplete) {
					onComplete();
				}
			};
			this._activeFinish = finish;

			if (skippable) {
				overlay.onclick = () => {
					finish();
				};
			} else {
				overlay.onclick = null;
			}

			requestAnimationFrame(() => {
				overlay.classList.add("tx-visible");
			});

			stepTimings.forEach((delay, idx) => {
				this._schedule(() => {
					const line = overlay.querySelector(`.tx-log-line[data-step="${idx}"]`);
					if (line) line.classList.add("active");
				}, delay);
			});

			this._schedule(finish, duration);
		},
	};

	window.TransitionFX = TransitionFX;

	// Run subtle operational boot intro only on secondary operational entry pages (keeps Home/Setup strictly 1 effect per page)
	document.addEventListener("DOMContentLoaded", () => {
		const page = document.body?.dataset?.page || "";
		if (page === "home" || page === "setup") return;
		const path = window.location.pathname || "";
		if (path.endsWith("multiplayer.html") || path.endsWith("master.html")) {
			TransitionFX.playAppBoot(false);
		}
	});
})();
