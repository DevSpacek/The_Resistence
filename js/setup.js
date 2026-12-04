document.addEventListener("DOMContentLoaded", () => {
	let selectedPlayerCount = null;
	const selectedSpecials = new Set();
	let playerNames = [];

	// App Shell View Switching (Home Hub <-> Single-Device Wizard)
	const homeHubView = document.getElementById("homeHubView");
	const setupView = document.getElementById("singleDeviceSetup");
	const btnOpenSingleSetup = document.getElementById("btnOpenSingleSetup");
	const btnBackToHome = document.getElementById("btnBackToHome");
	const wizardStep1 = document.getElementById("wizardStep1");
	const wizardStep2 = document.getElementById("wizardStep2");
	const wizardTabBtns = document.querySelectorAll("[data-wizard-step]");
	const btnGoToStep2 = document.getElementById("btnGoToStep2");
	const specialCountPill = document.getElementById("specialCountPill");

	function setWizardStep(step) {
		if (!wizardStep1 || !wizardStep2) return;
		wizardStep1.classList.toggle("hidden", step !== 1);
		wizardStep2.classList.toggle("hidden", step !== 2);
		wizardTabBtns.forEach((b) => {
			b.classList.toggle("active", parseInt(b.dataset.wizardStep, 10) === step);
		});
		window.scrollTo({ top: 0, behavior: "smooth" });
	}

	if (btnOpenSingleSetup && homeHubView && setupView) {
		btnOpenSingleSetup.addEventListener("click", () => {
			homeHubView.classList.add("hidden");
			setupView.classList.remove("hidden");
			setWizardStep(1);
		});
	}

	if (btnBackToHome && homeHubView && setupView) {
		btnBackToHome.addEventListener("click", () => {
			setupView.classList.add("hidden");
			homeHubView.classList.remove("hidden");
			window.scrollTo({ top: 0, behavior: "smooth" });
		});
	}

	wizardTabBtns.forEach((btn) => {
		btn.addEventListener("click", () => {
			setWizardStep(parseInt(btn.dataset.wizardStep, 10));
		});
	});

	if (btnGoToStep2) {
		btnGoToStep2.addEventListener("click", () => setWizardStep(2));
	}

	// Add animation indices to sections
	animateSections();

	// Add animation indices to character cards
	animateCharacterCards();

	// Check if there's saved history
	checkHistory();

	// Player count selection
	const playerButtons = document.querySelectorAll(".btn-player");
	playerButtons.forEach((btn) => {
		btn.addEventListener("click", () => {
			playerButtons.forEach((b) => b.classList.remove("selected"));
			btn.classList.add("selected");
			selectedPlayerCount = parseInt(btn.dataset.players);
			generatePlayerNameInputs();
			updateGameInfo();
			validateStart();
		});
	});

	// Generate compact 2-column player name inputs
	function generatePlayerNameInputs() {
		const container = document.getElementById("playerNamesContainer");
		const section = document.getElementById("playerNamesSection");

		if (!selectedPlayerCount) {
			section.style.display = "none";
			return;
		}

		section.style.display = "block";
		container.innerHTML = "";

		// Keep existing names if resizing
		const existingNames = [...playerNames];
		playerNames = [];

		for (let i = 0; i < selectedPlayerCount; i++) {
			const inputDiv = document.createElement("div");
			inputDiv.className = "player-name-input compact-name-field";
			inputDiv.style.setProperty("--input-index", i);

			const defaultLabel = `Jogador ${i + 1}`;
			const existingVal =
				existingNames[i] && existingNames[i] !== defaultLabel
					? existingNames[i]
					: "";

			inputDiv.innerHTML = `
				<span class="name-index-badge">${i + 1}</span>
				<input
					type="text"
					id="player${i}"
					placeholder="Agente ${i + 1}"
					data-index="${i}"
					value="${existingVal}"
					aria-label="Jogador ${i + 1}"
				>
			`;

			container.appendChild(inputDiv);

			const input = inputDiv.querySelector("input");
			input.addEventListener("input", (e) => {
				playerNames[i] = e.target.value.trim() || defaultLabel;
			});

			// Initialize with default or existing name
			playerNames[i] = existingNames[i] || defaultLabel;
		}
	}

	// Special character selection
	const characterCheckboxes = document.querySelectorAll(
		'.character-option input[type="checkbox"]'
	);
	characterCheckboxes.forEach((checkbox) => {
		checkbox.addEventListener("change", () => {
			if (checkbox.checked) {
				selectedSpecials.add(checkbox.value);

				// Show Comandante Falso options
				if (checkbox.value === "comandantefalso") {
					document.getElementById("comandanteFalsoOptions").style.display =
						"block";
				}

				// Show Desertor options
				if (checkbox.value === "desertor") {
					document.getElementById("desertorOptions").style.display = "block";
				}
			} else {
				selectedSpecials.delete(checkbox.value);

				// Hide Comandante Falso options
				if (checkbox.value === "comandantefalso") {
					document.getElementById("comandanteFalsoOptions").style.display =
						"none";
				}

				// Hide Desertor options
				if (checkbox.value === "desertor") {
					document.getElementById("desertorOptions").style.display = "none";
				}
			}
			updateGameInfo();
			validateStart();
		});
	});

	// Update game info display
	function updateGameInfo() {
		const gameInfo = document.getElementById("gameInfo");

		if (!selectedPlayerCount) {
			gameInfo.innerHTML =
				"<p>Selecione o número de jogadores para continuar</p>";
			return;
		}

		const spyCount = GameManager.getSpyCount(selectedPlayerCount);
		const resistanceCount = selectedPlayerCount - spyCount;

		let specialCount = selectedSpecials.size;
		if (selectedSpecials.has("desertor")) {
			specialCount += 1;
		}

		if (specialCountPill) {
			specialCountPill.textContent = specialCount;
			specialCountPill.classList.toggle("hidden", specialCount === 0);
		}

		let html = `
			<p class="summary-inline-line">
				<strong>${selectedPlayerCount} Agentes</strong>
				<span>•</span>
				<span class="sum-res">🛡️ ${resistanceCount}</span>
				<span>vs</span>
				<span class="sum-spy">🗡️ ${spyCount}</span>
				${specialCount > 0 ? `<span>•</span><span class="sum-spec">⭐ ${specialCount} esp.</span>` : ""}
			</p>
		`;

		if (selectedSpecials.size > 0) {
			// Validar espiões especiais
			const validation = validateSpySpecials();
			if (validation.overflow > 0) {
				html += `<p style="color: #f39c12; font-weight: bold; background: rgba(243, 156, 18, 0.1); padding: 12px; border-radius: 8px; border-left: 4px solid #f39c12; margin-top: 10px;">⚠️ ATENÇÃO: Você selecionou ${validation.selectedSpySpecials} personagem(ns) especial(is) espião(ões), mas há apenas ${validation.availableSlots} vaga(s) disponível(is). Apenas ${validation.availableSlots} será(ão) selecionado(s) aleatoriamente.</p>`;
			}
		}

		gameInfo.innerHTML = html;
	}

	// Validate spy special characters
	function validateSpySpecials() {
		if (!selectedPlayerCount) {
			return { selectedSpySpecials: 0, overflow: 0, availableSlots: 0 };
		}

		const spyCount = GameManager.getSpyCount(selectedPlayerCount);
		let spySpecialsCount = 0;

		// Count spy special characters (desertor adds 1 spy, so we count it)
		const spySpecials = [
			"assassino",
			"espiaocego",
			"agenteinvisivel",
			"comandantefalso",
		];
		selectedSpecials.forEach((special) => {
			if (spySpecials.includes(special)) {
				spySpecialsCount++;
			}
		});

		// Desertor adds 1 spy and 1 resistance, so count it as 1 spy slot
		if (selectedSpecials.has("desertor")) {
			spySpecialsCount++;
		}

		const overflow = Math.max(0, spySpecialsCount - spyCount);

		return {
			selectedSpySpecials: spySpecialsCount,
			overflow: overflow,
			availableSlots: spyCount,
		};
	}

	// Validate if game can start
	function validateStart() {
		const btnStart = document.getElementById("btnStart");

		if (selectedPlayerCount) {
			btnStart.disabled = false;
		} else {
			btnStart.disabled = true;
		}
	}

	// Save current configuration to history
	function saveToHistory() {
		const options = {
			comandanteFalsoKnows: false,
			desertoresKnowEachOther: false,
		};

		if (selectedSpecials.has("comandantefalso")) {
			const selectedOption = document.querySelector(
				'input[name="comandanteFalsoType"]:checked'
			);
			options.comandanteFalsoKnows = selectedOption.value === "knows";
		}

		if (selectedSpecials.has("desertor")) {
			const selectedOption = document.querySelector(
				'input[name="desertorType"]:checked'
			);
			options.desertoresKnowEachOther =
				selectedOption.value === "knowEachOther";
		}

		const history = {
			playerCount: selectedPlayerCount,
			playerNames: [...playerNames],
			selectedSpecials: Array.from(selectedSpecials),
			options: options,
			timestamp: Date.now(),
		};

		localStorage.setItem("resistanceHistory", JSON.stringify(history));
	}

	// Load configuration from history
	function loadFromHistory() {
		const saved = localStorage.getItem("resistanceHistory");
		if (!saved) {
			alert("Nenhum histórico encontrado!");
			return;
		}

		const history = JSON.parse(saved);

		// Set player count
		selectedPlayerCount = history.playerCount;
		playerButtons.forEach((btn) => {
			btn.classList.remove("selected");
			if (parseInt(btn.dataset.players) === history.playerCount) {
				btn.classList.add("selected");
			}
		});

		// Set player names
		playerNames = [...history.playerNames];
		generatePlayerNameInputs();

		// Set selected specials
		selectedSpecials.clear();
		characterCheckboxes.forEach((checkbox) => {
			checkbox.checked = false;
		});

		history.selectedSpecials.forEach((special) => {
			selectedSpecials.add(special);
			const checkbox = document.getElementById(special);
			if (checkbox) {
				checkbox.checked = true;

				// Show options if needed
				if (special === "comandantefalso") {
					document.getElementById("comandanteFalsoOptions").style.display =
						"block";
					const option = history.options.comandanteFalsoKnows
						? "knows"
						: "doesntKnow";
					document.querySelector(
						`input[name="comandanteFalsoType"][value="${option}"]`
					).checked = true;
				}

				if (special === "desertor") {
					document.getElementById("desertorOptions").style.display = "block";
					const option = history.options.desertoresKnowEachOther
						? "knowEachOther"
						: "dontKnow";
					document.querySelector(
						`input[name="desertorType"][value="${option}"]`
					).checked = true;
				}
			}
		});

		updateGameInfo();
		validateStart();

		alert("✅ Configuração carregada com sucesso!");
	}

	// Check if history exists
	function checkHistory() {
		const saved = localStorage.getItem("resistanceHistory");
		const btnLoad = document.getElementById("btnLoadHistory");
		const btnClear = document.getElementById("btnClearHistory");
		const historyInfo = document.getElementById("historyInfo");

		if (saved) {
			const history = JSON.parse(saved);
			const date = new Date(history.timestamp);
			const dateStr = date.toLocaleString("pt-BR");

			btnLoad.disabled = false;
			btnClear.disabled = false;
			historyInfo.style.display = "block";
			historyInfo.textContent = `Última configuração: ${history.playerCount} jogadores - ${dateStr}`;
		} else {
			btnLoad.disabled = true;
			btnClear.disabled = true;
			historyInfo.style.display = "none";
		}
	}

	// Clear history
	function clearHistory() {
		localStorage.removeItem("resistanceHistory");
		checkHistory();
	}

	// Load History Button
	document
		.getElementById("btnLoadHistory")
		.addEventListener("click", loadFromHistory);

	// Clear History Button
	document
		.getElementById("btnClearHistory")
		.addEventListener("click", clearHistory);

	// Start game
	document.getElementById("btnStart").addEventListener("click", () => {
		if (!selectedPlayerCount) {
			selectedPlayerCount = 5;
			generatePlayerNameInputs();
		}

		// Save to history before starting
		saveToHistory();

		// Get options
		const options = {
			comandanteFalsoKnows: false,
			desertoresKnowEachOther: false,
		};

		if (selectedSpecials.has("comandantefalso")) {
			const selectedOption = document.querySelector(
				'input[name="comandanteFalsoType"]:checked'
			);
			if (selectedOption) {
				options.comandanteFalsoKnows = selectedOption.value === "knows";
			}
		}

		if (selectedSpecials.has("desertor")) {
			const selectedOption = document.querySelector(
				'input[name="desertorType"]:checked'
			);
			if (selectedOption) {
				options.desertoresKnowEachOther =
					selectedOption.value === "knowEachOther";
			}
		}

		// Distribute roles
		const roles = GameManager.distributeRoles(
			selectedPlayerCount,
			Array.from(selectedSpecials),
			options,
			playerNames
		);

		// Save game state
		GameManager.saveGame(
			selectedPlayerCount,
			roles,
			playerNames,
			options,
			Array.from(selectedSpecials)
		);

		// Navigate to reveal screen after cinematic game-start transition
		const goToReveal = () => {
			const navLink = document.createElement("a");
			navLink.href = "reveal.html?v=14";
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

	// Animation functions
	function animateSections() {
		const sections = document.querySelectorAll(".config-section");
		sections.forEach((section, index) => {
			section.style.setProperty("--section-index", index);
		});
	}

	function animateCharacterCards() {
		const cards = document.querySelectorAll(".character-card");
		cards.forEach((card, index) => {
			card.style.setProperty("--card-index", index);
		});
	}

	// Pre-select 5 players by default so the Start button is immediately ready
	const defaultPlayerBtn = document.querySelector('.btn-player[data-players="5"]');
	if (defaultPlayerBtn) {
		defaultPlayerBtn.classList.add("selected");
		selectedPlayerCount = 5;
		generatePlayerNameInputs();
	}

	// Initialize
	updateGameInfo();
	validateStart();
});
