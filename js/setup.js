// Setup Controller — Mesa de Operações + Cylinder Carousel 3D
document.addEventListener("DOMContentLoaded", () => {
	const SPECIAL_ROLES = [
		{
			id: "comandante",
			num: "01",
			name: "Comandante",
			faction: "resistance",
			factionLabel: "Resistência",
			ability: "Conhece todos os espiões (exceto Invisível).",
			imgFantasy: "images_fantasy/comandante.jpg",
			imgClassic: "images_back/ally-1-en.jpg",
		},
		{
			id: "guardacostas",
			num: "02",
			name: "Guarda-Costas",
			faction: "resistance",
			factionLabel: "Resistência",
			ability: "Sabe quem é o Comandante e o protege.",
			imgFantasy: "images_fantasy/guardacostas.jpg",
			imgClassic: "images_back/ally-2-en.jpg",
		},
		{
			id: "assassino",
			num: "03",
			name: "Assassino",
			faction: "spy",
			factionLabel: "Espião",
			ability: "Tiro final no Comandante se a Resistência vencer.",
			imgFantasy: "images_fantasy/assassino.jpg",
			imgClassic: "images_back/axis-1-en.jpg",
		},
		{
			id: "espiaocego",
			num: "04",
			name: "Espião Cego",
			faction: "spy",
			factionLabel: "Espião",
			ability: "Isolado dos outros espiões; Comandante o vê.",
			imgFantasy: "images_fantasy/espiaocego.jpg",
			imgClassic: "images_back/axis-2-en.jpg",
		},
		{
			id: "agenteinvisivel",
			num: "05",
			name: "Agente Invisível",
			faction: "spy",
			factionLabel: "Espião",
			ability: "Oculto ao Comandante, mas conhece os espiões.",
			imgFantasy: "images_fantasy/agenteinvisivel.jpg",
			imgClassic: "images_back/axis-3-en.jpg",
		},
		{
			id: "comandantefalso",
			num: "06",
			name: "Comandante Falso",
			faction: "spy",
			factionLabel: "Espião",
			ability: "Engana o Guarda-Costas passando-se por Comandante.",
			imgFantasy: "images_fantasy/comandantefalso.jpg",
			imgClassic: "images_back/axis-4.jpg",
		},
		{
			id: "desertor",
			num: "07",
			name: "Desertor (Par)",
			faction: "neutral",
			factionLabel: "Ambas Facções",
			ability: "1 Resistência + 1 Espião que podem trocar de lado.",
			imgFantasy: "images_fantasy/desertor-ally.jpg",
			imgClassic: "images_back/ally-5.jpg",
		},
	];

	let selectedPlayerCount = 5;
	const selectedSpecials = new Set();
	let playerNames = [];

	const ringEl = document.getElementById("cylRing");
	const stageEl = document.getElementById("cylStage");
	const heroBannerEl = document.getElementById("setupHeroBanner");
	const heroMapImg = document.getElementById("setupHeroMapImg");
	const routeLabelEl = document.getElementById("setupRouteLabel");
	const pinTrackEl = document.getElementById("configuradorTrack");
	const historyInfoEl = document.getElementById("historyInfo");

	// Theme sync for map + cylinder cards
	function applySetupThemeAssets(theme) {
		const isClassic = theme === "classic";
		if (heroMapImg) {
			heroMapImg.src = isClassic ? "images_back/mission-map.png" : "images_fantasy/mission-map.jpg";
		}
		if (routeLabelEl) {
			routeLabelEl.textContent = isClassic ? "01 RESCUE → 05 AMBUSH" : "01 BOSQUE → 05 CIDADELA";
		}
		if (ringEl) {
			ringEl.querySelectorAll(".cyl-card").forEach((card, idx) => {
				const img = card.querySelector(".cyl-card-img");
				if (img && SPECIAL_ROLES[idx]) {
					img.src = isClassic ? SPECIAL_ROLES[idx].imgClassic : SPECIAL_ROLES[idx].imgFantasy;
				}
			});
		}
	}

	window.addEventListener("resistanceThemeChanged", (e) => {
		applySetupThemeAssets(e?.detail?.theme || GameManager.getTheme());
	});

	// Populate 7 cards inside Cylinder 3D
	const stepDeg = 360 / SPECIAL_ROLES.length;
	const radiusPx = 320;
	let cardEls = [];

	if (ringEl) {
		const initialTheme = GameManager.getTheme();
		SPECIAL_ROLES.forEach((role, idx) => {
			const btn = document.createElement("button");
			btn.type = "button";
			btn.className = "cyl-card";
			btn.dataset.roleId = role.id;
			btn.dataset.faction = role.faction;
			btn.dataset.index = String(idx);
			btn.setAttribute("aria-pressed", "false");
			btn.innerHTML = `
				<img src="${initialTheme === "classic" ? role.imgClassic : role.imgFantasy}" alt="${role.name}" class="cyl-card-img" width="205" height="308">
				<div class="cyl-card-scrim" aria-hidden="true"></div>
				<div class="cyl-card-top">
					<span class="card-num">${role.num}</span>
					<span class="card-status-pill">Recrutar</span>
				</div>
				<div class="cyl-card-meta">
					<span class="card-faction-tag">${role.factionLabel}</span>
					<span class="card-role-name">${role.name}</span>
					<span class="card-role-ability">${role.ability}</span>
				</div>
			`;
			ringEl.appendChild(btn);
		});
		cardEls = Array.from(ringEl.querySelectorAll(".cyl-card"));
	}

	applySetupThemeAssets(GameManager.getTheme());

	function syncCardVisualStates() {
		cardEls.forEach((card) => {
			const id = card.dataset.roleId;
			const isSelected = selectedSpecials.has(id);
			card.setAttribute("aria-pressed", isSelected ? "true" : "false");
			const pill = card.querySelector(".card-status-pill");
			if (pill) pill.textContent = isSelected ? "Convocado" : "Recrutar";
		});

		const cfOpts = document.getElementById("comandanteFalsoOptions");
		const desOpts = document.getElementById("desertorOptions");
		if (cfOpts) cfOpts.style.display = selectedSpecials.has("comandantefalso") ? "block" : "none";
		if (desOpts) desOpts.style.display = selectedSpecials.has("desertor") ? "block" : "none";
	}

	// Player count buttons
	const playerButtons = document.querySelectorAll(".btn-player");
	playerButtons.forEach((btn) => {
		btn.addEventListener("click", () => {
			selectedPlayerCount = parseInt(btn.dataset.players, 10);
			playerButtons.forEach((b) => {
				const active = b === btn;
				b.classList.toggle("selected", active);
				b.setAttribute("aria-pressed", active ? "true" : "false");
			});
			generatePlayerNameInputs();
			updateGameInfo();
			validateStart();
		});
	});

	function generatePlayerNameInputs() {
		const container = document.getElementById("playerNamesContainer");
		const section = document.getElementById("playerNamesSection");
		if (!container || !section) return;

		section.style.display = "block";
		const existingNames = [...playerNames];
		container.innerHTML = "";
		playerNames = [];

		for (let i = 0; i < selectedPlayerCount; i++) {
			const inputDiv = document.createElement("div");
			inputDiv.className = "player-name-input compact-name-field";

			const defaultLabel = `Jogador ${i + 1}`;
			const existingVal = existingNames[i] && existingNames[i] !== defaultLabel ? existingNames[i] : "";
			const padNum = String(i + 1).padStart(2, "0");

			inputDiv.innerHTML = `
				<span class="name-index-badge">${padNum}</span>
				<input
					type="text"
					id="player${i}"
					placeholder="Agente ${padNum}"
					data-index="${i}"
					value="${existingVal}"
					aria-label="Nome do Agente ${padNum}"
				>
			`;
			container.appendChild(inputDiv);

			const input = inputDiv.querySelector("input");
			input.addEventListener("input", (e) => {
				playerNames[i] = e.target.value.trim() || defaultLabel;
			});
			playerNames[i] = existingNames[i] || defaultLabel;
		}
	}

	function validateSpySpecials() {
		const spyCount = GameManager.getSpyCount(selectedPlayerCount);
		const spySpecials = ["assassino", "espiaocego", "agenteinvisivel", "comandantefalso"];
		let spySpecialsCount = 0;
		selectedSpecials.forEach((sp) => {
			if (spySpecials.includes(sp)) spySpecialsCount++;
		});
		if (selectedSpecials.has("desertor")) {
			spySpecialsCount++;
		}
		return {
			selectedSpySpecials: spySpecialsCount,
			overflow: Math.max(0, spySpecialsCount - spyCount),
			availableSlots: spyCount,
		};
	}

	function updateGameInfo() {
		const gameInfo = document.getElementById("gameInfo");
		const overflowEl = document.getElementById("spyOverflowWarning");
		const cylSummary = document.getElementById("cylSelectedSummary");
		const cylCountEl = document.getElementById("cylCountReadout");

		const spyCount = GameManager.getSpyCount(selectedPlayerCount);
		const resistanceCount = selectedPlayerCount - spyCount;

		let specialCount = selectedSpecials.size;
		if (selectedSpecials.has("desertor")) specialCount += 1;

		if (gameInfo) {
			gameInfo.innerHTML = `
				<p class="summary-inline-line">
					<strong>${selectedPlayerCount} Agentes</strong>
					<span>•</span>
					<span class="sum-res">🛡️ ${resistanceCount} Resistência</span>
					<span>vs</span>
					<span class="sum-spy">🗡️ ${spyCount} Espiões</span>
					${specialCount > 0 ? `<span>•</span><span class="sum-spec">⭐ ${specialCount} esp.</span>` : ""}
				</p>
			`;
		}

		if (cylSummary) {
			if (selectedSpecials.size === 0) {
				cylSummary.textContent = "Nenhum especialista convocado — toque em qualquer carta para incluir";
			} else {
				const activeNames = SPECIAL_ROLES.filter((r) => selectedSpecials.has(r.id)).map((r) => r.name);
				cylSummary.textContent = `Convocados: ${activeNames.join(" • ")}`;
			}
		}

		if (cylCountEl) {
			cylCountEl.textContent = `${String(specialCount).padStart(2, "0")} CONVOCADOS`;
		}

		if (overflowEl) {
			const validation = validateSpySpecials();
			if (validation.overflow > 0) {
				overflowEl.classList.remove("hidden");
				overflowEl.textContent = `⚠️ Você selecionou ${validation.selectedSpySpecials} papéis de Espião, mas há ${validation.availableSlots} vaga(s). O sorteio escolherá ${validation.availableSlots} aleatoriamente.`;
			} else {
				overflowEl.classList.add("hidden");
				overflowEl.textContent = "";
			}
		}
	}

	function validateStart() {
		const btnStart = document.getElementById("btnStart");
		if (btnStart) btnStart.disabled = !selectedPlayerCount;
	}

	function showHistoryMessage(msg) {
		if (!historyInfoEl) return;
		historyInfoEl.textContent = msg;
		historyInfoEl.classList.remove("hidden");
	}

	function saveToHistory() {
		const options = {
			comandanteFalsoKnows: false,
			desertoresKnowEachOther: false,
		};
		if (selectedSpecials.has("comandantefalso")) {
			const opt = document.querySelector('input[name="comandanteFalsoType"]:checked');
			options.comandanteFalsoKnows = opt ? opt.value === "knows" : false;
		}
		if (selectedSpecials.has("desertor")) {
			const opt = document.querySelector('input[name="desertorType"]:checked');
			options.desertoresKnowEachOther = opt ? opt.value === "knowEachOther" : false;
		}
		const history = {
			playerCount: selectedPlayerCount,
			playerNames: [...playerNames],
			selectedSpecials: Array.from(selectedSpecials),
			options,
			timestamp: Date.now(),
		};
		localStorage.setItem("resistanceHistory", JSON.stringify(history));
	}

	function checkHistory() {
		const saved = localStorage.getItem("resistanceHistory");
		const btnLoad = document.getElementById("btnLoadHistory");
		const btnClear = document.getElementById("btnClearHistory");

		if (saved) {
			const history = JSON.parse(saved);
			const dateStr = new Date(history.timestamp).toLocaleString("pt-BR");
			if (btnLoad) btnLoad.disabled = false;
			if (btnClear) btnClear.disabled = false;
			showHistoryMessage(`Última mesa salva: ${history.playerCount} jogadores • ${dateStr}`);
		} else {
			if (btnLoad) btnLoad.disabled = true;
			if (btnClear) btnClear.disabled = true;
			if (historyInfoEl) historyInfoEl.classList.add("hidden");
		}
	}

	function loadFromHistory() {
		const saved = localStorage.getItem("resistanceHistory");
		if (!saved) {
			showHistoryMessage("Nenhum histórico salvo encontrado.");
			return;
		}
		const history = JSON.parse(saved);
		selectedPlayerCount = history.playerCount || 5;
		playerButtons.forEach((btn) => {
			const active = parseInt(btn.dataset.players, 10) === selectedPlayerCount;
			btn.classList.toggle("selected", active);
			btn.setAttribute("aria-pressed", active ? "true" : "false");
		});

		playerNames = [...(history.playerNames || [])];
		generatePlayerNameInputs();

		selectedSpecials.clear();
		(history.selectedSpecials || []).forEach((sp) => selectedSpecials.add(sp));

		if (history.options) {
			const cfVal = history.options.comandanteFalsoKnows ? "knows" : "doesntKnow";
			const cfInput = document.querySelector(`input[name="comandanteFalsoType"][value="${cfVal}"]`);
			if (cfInput) cfInput.checked = true;

			const desVal = history.options.desertoresKnowEachOther ? "knowEachOther" : "dontKnow";
			const desInput = document.querySelector(`input[name="desertorType"][value="${desVal}"]`);
			if (desInput) desInput.checked = true;
		}

		syncCardVisualStates();
		updateGameInfo();
		validateStart();
		showHistoryMessage(`✅ Configuração carregada: ${selectedPlayerCount} jogadores.`);
	}

	function clearHistory() {
		localStorage.removeItem("resistanceHistory");
		checkHistory();
		showHistoryMessage("Histórico limpo.");
	}

	document.getElementById("btnLoadHistory")?.addEventListener("click", loadFromHistory);
	document.getElementById("btnClearHistory")?.addEventListener("click", clearHistory);

	// Start Game -> Reveal
	document.getElementById("btnStart")?.addEventListener("click", () => {
		saveToHistory();

		const options = {
			comandanteFalsoKnows: false,
			desertoresKnowEachOther: false,
		};
		if (selectedSpecials.has("comandantefalso")) {
			const sel = document.querySelector('input[name="comandanteFalsoType"]:checked');
			if (sel) options.comandanteFalsoKnows = sel.value === "knows";
		}
		if (selectedSpecials.has("desertor")) {
			const sel = document.querySelector('input[name="desertorType"]:checked');
			if (sel) options.desertoresKnowEachOther = sel.value === "knowEachOther";
		}

		const roles = GameManager.distributeRoles(
			selectedPlayerCount,
			Array.from(selectedSpecials),
			options,
			playerNames
		);

		GameManager.saveGame(
			selectedPlayerCount,
			roles,
			playerNames,
			options,
			Array.from(selectedSpecials)
		);

		const goToReveal = () => {
			const navLink = document.createElement("a");
			navLink.href = "reveal.html?v=16";
			navLink.style.display = "none";
			document.body.appendChild(navLink);
			navLink.click();
		};

		if (window.TransitionFX) {
			window.TransitionFX.playGameStart({
				playerCount: selectedPlayerCount,
				mode: "single",
				onComplete: goToReveal,
			});
		} else {
			goToReveal();
		}
	});

	// Cylinder Carousel 3D Engine (Scroll Scrub + Pointer Drag with Inertia + Mobile Scroll-Snap)
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	let lenis = null;
	if (false && !reducedMotion && window.Lenis) { // desativado: scroll nativo responde imediatamente
		lenis = new Lenis({
			duration: 1.1,
			easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
			smoothWheel: true,
		});
	}

	let scrollAngle = 0;
	let dragAngle = 0;
	let targetDragAngle = 0;
	let dragVelocity = 0;
	let isDragging = false;
	let lastX = 0;
	let movedDistance = 0;
	let smoothHero = 0;
	let smoothCyl = 0;
	let rafId = null;

	function isDesktop3D() {
		return !reducedMotion && window.innerWidth >= 768;
	}

	function layoutCylinder() {
		if (!ringEl) return;
		if (!isDesktop3D()) {
			ringEl.style.transform = "";
			cardEls.forEach((c) => {
				c.style.transform = "";
				c.style.opacity = "";
				c.style.filter = "";
				c.style.zIndex = "";
			});
			return;
		}

		const totalAngle = scrollAngle + dragAngle;
		ringEl.style.transform = `rotateX(-4deg) rotateY(${totalAngle.toFixed(2)}deg)`;

		cardEls.forEach((card, idx) => {
			const cardBaseAngle = idx * stepDeg;
			const worldAngle = (((cardBaseAngle + totalAngle) % 360) + 360) % 360;
			const rad = (worldAngle * Math.PI) / 180;
			const frontFactor = Math.cos(rad);

			const scale = 0.86 + Math.max(0, frontFactor) * 0.16;
			const opacity = 0.34 + (frontFactor + 1) * 0.5 * 0.66;
			const brightness = 0.52 + (frontFactor + 1) * 0.5 * 0.48;

			card.style.transform = `rotateY(${cardBaseAngle.toFixed(2)}deg) translateZ(${radiusPx}px) scale(${scale.toFixed(3)})`;
			card.style.opacity = opacity.toFixed(3);
			card.style.filter = `brightness(${brightness.toFixed(2)})`;
			card.style.zIndex = String(Math.round((frontFactor + 1) * 50));
		});
	}

	cardEls.forEach((card) => {
		card.addEventListener("click", () => {
			if (movedDistance > 6) return;
			const id = card.dataset.roleId;
			if (selectedSpecials.has(id)) {
				selectedSpecials.delete(id);
			} else {
				selectedSpecials.add(id);
			}
			syncCardVisualStates();
			updateGameInfo();
		});
	});

	document.getElementById("btnCylPrev")?.addEventListener("click", () => {
		targetDragAngle += stepDeg;
	});

	document.getElementById("btnCylNext")?.addEventListener("click", () => {
		targetDragAngle -= stepDeg;
	});

	if (stageEl) {
		stageEl.addEventListener("pointerdown", (e) => {
			if (!isDesktop3D()) return;
			isDragging = true;
			lastX = e.clientX;
			movedDistance = 0;
			dragVelocity = 0;
			stageEl.classList.add("is-dragging");
		});
	}

	window.addEventListener("pointermove", (e) => {
		if (!isDragging || !isDesktop3D()) return;
		const dx = e.clientX - lastX;
		movedDistance += Math.abs(dx);
		dragVelocity = dx * 0.36;
		targetDragAngle += dragVelocity;
		dragAngle = targetDragAngle;
		lastX = e.clientX;
	});

	window.addEventListener("pointerup", () => {
		if (!isDragging) return;
		isDragging = false;
		if (stageEl) stageEl.classList.remove("is-dragging");
		setTimeout(() => {
			movedDistance = 0;
		}, 40);
	});

	function clamp01(v) {
		return v < 0 ? 0 : v > 1 ? 1 : v;
	}

	function tick(now) {
		if (lenis) lenis.raf(now);

		if (isDesktop3D()) {
			if (heroBannerEl && heroMapImg) {
				const hRect = heroBannerEl.getBoundingClientRect();
				const targetHero = clamp01(-hRect.top / Math.max(1, hRect.height));
				smoothHero += (targetHero - smoothHero) * 0.35;
				heroMapImg.style.transform = `scale(${(1.14 - smoothHero * 0.14).toFixed(4)})`;
			}

			if (pinTrackEl) {
				const tRect = pinTrackEl.getBoundingClientRect();
				const scrollable = Math.max(1, tRect.height - window.innerHeight);
				const targetCyl = clamp01(-tRect.top / scrollable);
				smoothCyl += (targetCyl - smoothCyl) * 0.3;
				scrollAngle = -smoothCyl * 360;
			}

			if (!isDragging && Math.abs(dragVelocity) > 0.04) {
				targetDragAngle += dragVelocity;
				dragVelocity *= 0.92;
			} else if (!isDragging) {
				dragVelocity = 0;
			}
			dragAngle += (targetDragAngle - dragAngle) * 0.18;
		}

		layoutCylinder();
		if (!reducedMotion) {
			rafId = requestAnimationFrame(tick);
		}
	}

	// Initialize default 5-player setup
	const defaultBtn = document.querySelector('.btn-player[data-players="5"]');
	if (defaultBtn) {
		defaultBtn.classList.add("selected");
		defaultBtn.setAttribute("aria-pressed", "true");
	}
	generatePlayerNameInputs();
	checkHistory();
	syncCardVisualStates();
	updateGameInfo();
	validateStart();
	layoutCylinder();

	if (!reducedMotion) {
		rafId = requestAnimationFrame(tick);
	}

	window.addEventListener("resize", layoutCylinder);
	window.addEventListener("pagehide", () => {
		if (rafId) cancelAnimationFrame(rafId);
		if (lenis) lenis.destroy();
	});
});
