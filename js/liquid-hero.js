// WebGL1 Liquid Cursor Reveal (Theme-Aware: Fantasy & Classic) + Manifesto Scroll Engine
(function () {
	document.addEventListener("DOMContentLoaded", () => {
		const stageEl = document.getElementById("webglStage");
		const canvas = document.getElementById("liquidCanvas");
		const stickyTrack = document.getElementById("stickyTrack");
		const manifestoEl = document.getElementById("manifesto");
		const badgeEl = document.getElementById("badgeInstruction");
		const legendEl = document.getElementById("heroLayerLegend");

		if (!stageEl || !canvas || !stickyTrack || !manifestoEl) return;

		const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const isTouchOnly = window.matchMedia("(hover: none)").matches;

		if (isTouchOnly && badgeEl) {
			badgeEl.textContent = "Descubra quem trai a mesa";
		}

		const wordEls = Array.from(document.querySelectorAll("#marqueeWords .word-inner"));
		const highlightLines = Array.from(document.querySelectorAll(".highlight-line"));

		// Smooth Scroll (Lenis + GSAP if available, native fallback otherwise)
		let lenis = null;
		if (false && !reducedMotion && window.Lenis) { // desativado: smoothing duplo causava atraso no scroll
			lenis = new Lenis({
				duration: 1.15,
				easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
				smoothWheel: true,
			});
		}

		const ctaBtn = document.getElementById("ctaChooseOp");
		if (ctaBtn) {
			ctaBtn.addEventListener("click", (e) => {
				if (lenis) {
					e.preventDefault();
					lenis.scrollTo(manifestoEl, { offset: 0 });
				} else {
					e.preventDefault();
					manifestoEl.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
				}
			});
		}

		// Legend update per theme
		function updateLegend(theme) {
			if (!legendEl) return;
			if (theme === "classic") {
				legendEl.innerHTML = `
					<span class="legend-dot"><i style="background: var(--accent-brand);"></i> Frente: Emblema Clássico</span>
					<span class="legend-dot"><i style="background: var(--accent-spy-bright);"></i> Cursor: Mapa Tático</span>
				`;
			} else {
				legendEl.innerHTML = `
					<span class="legend-dot"><i style="background: var(--accent-brand);"></i> Frente: Salão Fantasia</span>
					<span class="legend-dot"><i style="background: var(--accent-spy-bright);"></i> Cursor: Brasão &amp; Emblemas</span>
				`;
			}
		}

		let currentTheme = window.GameManager ? window.GameManager.getTheme() : "fantasy";
		updateLegend(currentTheme);

		// WebGL1 setup
		const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
		if (!gl) {
			stageEl.classList.add("is-fallback");
			return;
		}

		function compileShader(type, src) {
			const sh = gl.createShader(type);
			gl.shaderSource(sh, src);
			gl.compileShader(sh);
			if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
				console.error("WebGL Shader error:", gl.getShaderInfoLog(sh));
				gl.deleteShader(sh);
				return null;
			}
			return sh;
		}

		const vsSrc = `
			attribute vec2 aPos;
			attribute vec2 aUv;
			varying vec2 vUv;
			void main() {
				vUv = aUv;
				gl_Position = vec4(aPos, 0.0, 1.0);
			}
		`;

		const fsSrc = `
			precision highp float;
			varying vec2 vUv;
			uniform sampler2D uTexTop;
			uniform sampler2D uTexHidden;
			uniform sampler2D uTrail;
			uniform vec2 uResolution;
			uniform vec2 uTopSize;
			uniform vec2 uHiddenSize;
			uniform float uTime;
			uniform float uScrollMix;
			uniform float uIdleHint;
			uniform vec3 uRimColor;

			vec2 getCoverUv(vec2 uv, vec2 res, vec2 imgSize, float anchorY) {
				float screenAspect = res.x / max(res.y, 1.0);
				float imgAspect = imgSize.x / max(imgSize.y, 1.0);
				vec2 scale = vec2(1.0);
				if (screenAspect > imgAspect) {
					scale.y = imgAspect / screenAspect;
				} else {
					scale.x = screenAspect / imgAspect;
				}
				vec2 offset = vec2(0.5, anchorY);
				return (uv - offset) * scale + offset;
			}

			float hash(vec2 p) {
				return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
			}

			float noise(vec2 p) {
				vec2 i = floor(p);
				vec2 f = fract(p);
				vec2 u = f * f * (3.0 - 2.0 * f);
				return mix(
					mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
					mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
					u.y
				);
			}

			float fbm(vec2 p) {
				float v = 0.0;
				float a = 0.5;
				for (int i = 0; i < 4; i++) {
					v += a * noise(p);
					p *= 2.04;
					a *= 0.5;
				}
				return v;
			}

			void main() {
				float n1 = fbm(vUv * 5.2 + vec2(uTime * 0.16, -uTime * 0.11));
				float n2 = fbm(vUv * 9.5 - vec2(uTime * 0.22, uTime * 0.14));

				vec2 trailUv = vUv + (vec2(n1, n2) - 0.5) * 0.065;
				float trail = texture2D(uTrail, clamp(trailUv, 0.0, 1.0)).r;

				vec2 hintCenter = vec2(0.62 + sin(uTime * 0.5) * 0.04, 0.54 + cos(uTime * 0.4) * 0.04);
				float aspect = uResolution.x / max(uResolution.y, 1.0);
				vec2 diff = (vUv - hintCenter) * vec2(aspect, 1.0);
				float dist = length(diff);
				float idleBlob = smoothstep(0.32, 0.06, dist + (n1 - 0.5) * 0.16) * uIdleHint * 0.72;

				float scrollWave = smoothstep(0.05, 0.95, uScrollMix + (n1 - 0.5) * 0.22) * uScrollMix;
				float combined = max(trail, max(idleBlob, scrollWave));
				float mask = smoothstep(0.14, 0.62, combined + (n2 - 0.5) * 0.18);

				float edge = mask * (1.0 - mask) * 4.0;
				vec2 refractOffset = vec2(n1 - 0.5, n2 - 0.5) * (0.045 * edge);

				vec2 uvTop = getCoverUv(clamp(vUv + refractOffset, 0.0, 1.0), uResolution, uTopSize, 0.58);
				vec2 uvHidden = getCoverUv(clamp(vUv - refractOffset * 0.8, 0.0, 1.0), uResolution, uHiddenSize, 0.52);

				vec4 colTop = texture2D(uTexTop, clamp(uvTop, 0.002, 0.998));
				vec4 colHidden = texture2D(uTexHidden, clamp(uvHidden, 0.002, 0.998));

				vec3 col = mix(colTop.rgb, colHidden.rgb, mask);
				col += uRimColor * edge * 0.14;
				gl_FragColor = vec4(col, 1.0);
			}
		`;

		const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
		const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
		if (!vs || !fs) {
			stageEl.classList.add("is-fallback");
			return;
		}

		const prog = gl.createProgram();
		gl.attachShader(prog, vs);
		gl.attachShader(prog, fs);
		gl.linkProgram(prog);
		gl.useProgram(prog);

		const quadData = new Float32Array([
			-1, -1, 0, 0,
			 1, -1, 1, 0,
			-1,  1, 0, 1,
			 1,  1, 1, 1,
		]);
		const buf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);

		const locPos = gl.getAttribLocation(prog, "aPos");
		const locUv = gl.getAttribLocation(prog, "aUv");
		gl.enableVertexAttribArray(locPos);
		gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 16, 0);
		gl.enableVertexAttribArray(locUv);
		gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 16, 8);

		function createNpotTexture(initPixel) {
			const tex = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(initPixel));
			return tex;
		}

		function uploadCanvasToTexture(tex, sourceEl) {
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceEl);
		}

		function loadImage(src) {
			return new Promise((resolve) => {
				const img = new Image();
				img.onload = () => resolve(img);
				img.onerror = () => resolve(null);
				img.src = src;
			});
		}

		// Theme texture store (Fantasy + Classic pairs)
		const texSets = {
			fantasy: {
				top: createNpotTexture([11, 13, 18, 255]),
				hidden: createNpotTexture([24, 20, 28, 255]),
				topSize: [800, 1200],
				hiddenSize: [1440, 1080],
				rim: [0.788, 0.635, 0.357],
			},
			classic: {
				top: createNpotTexture([17, 16, 14, 255]),
				hidden: createNpotTexture([45, 38, 28, 255]),
				topSize: [1440, 1080],
				hiddenSize: [1440, 1080],
				rim: [0.788, 0.478, 0.243],
			},
		};
		const texTrail = createNpotTexture([0, 0, 0, 255]);

		// Build Fantasy Top (Council Scene) & Fantasy Hidden (Dual-Faction Crest + Allied/Spy Emblems)
		async function buildFantasyTextures() {
			const [bgImg, crestImg, allyImg, spyImg] = await Promise.all([
				loadImage("images_fantasy/main-background.jpg"),
				loadImage("icon-maskable-512.png"),
				loadImage("images_fantasy/token-ally.png"),
				loadImage("images_fantasy/token-axis.png"),
			]);

			if (bgImg) {
				texSets.fantasy.topSize = [bgImg.naturalWidth || 800, bgImg.naturalHeight || 1200];
				uploadCanvasToTexture(texSets.fantasy.top, bgImg);
			}

			// Composite 1440x1080 Emblems Layer
			const c = document.createElement("canvas");
			c.width = 1440;
			c.height = 1080;
			const ctx = c.getContext("2d");

			ctx.fillStyle = "#080B12";
			ctx.fillRect(0, 0, 1440, 1080);

			// Divided faction ambient wash (Sapphire left / Crimson right)
			const leftGlow = ctx.createRadialGradient(480, 520, 40, 480, 520, 520);
			leftGlow.addColorStop(0, "rgba(78, 122, 148, 0.28)");
			leftGlow.addColorStop(1, "rgba(8, 11, 18, 0)");
			ctx.fillStyle = leftGlow;
			ctx.fillRect(0, 0, 1440, 1080);

			const rightGlow = ctx.createRadialGradient(1120, 520, 40, 1120, 520, 520);
			rightGlow.addColorStop(0, "rgba(158, 42, 43, 0.28)");
			rightGlow.addColorStop(1, "rgba(8, 11, 18, 0)");
			ctx.fillStyle = rightGlow;
			ctx.fillRect(0, 0, 1440, 1080);

			// Noble anchor right of left-aligned hero headline
			const cx = 860;
			const cy = 500;

			// Fine arcane constellation rings
			ctx.strokeStyle = "rgba(201, 162, 91, 0.24)";
			ctx.lineWidth = 1.5;
			[210, 290, 390].forEach((r) => {
				ctx.beginPath();
				ctx.arc(cx, cy, r, 0, Math.PI * 2);
				ctx.stroke();
			});

			// Horizontal axis rule through emblems
			const lineGrad = ctx.createLinearGradient(cx - 420, cy, cx + 420, cy);
			lineGrad.addColorStop(0, "rgba(78, 122, 148, 0)");
			lineGrad.addColorStop(0.25, "rgba(201, 162, 91, 0.4)");
			lineGrad.addColorStop(0.75, "rgba(201, 162, 91, 0.4)");
			lineGrad.addColorStop(1, "rgba(158, 42, 43, 0)");
			ctx.strokeStyle = lineGrad;
			ctx.beginPath();
			ctx.moveTo(cx - 420, cy);
			ctx.lineTo(cx + 420, cy);
			ctx.stroke();

			// Flanking tokens
			if (allyImg) {
				ctx.save();
				ctx.globalAlpha = 0.88;
				ctx.drawImage(allyImg, cx - 340, cy - 95, 190, 190);
				ctx.restore();
			}
			if (spyImg) {
				ctx.save();
				ctx.globalAlpha = 0.88;
				ctx.drawImage(spyImg, cx + 150, cy - 95, 190, 190);
				ctx.restore();
			}

			// Central merged dual-faction crest feathered softly at edges
			if (crestImg) {
				const crestBox = document.createElement("canvas");
				crestBox.width = 440;
				crestBox.height = 440;
				const cCtx = crestBox.getContext("2d");
				cCtx.drawImage(crestImg, 0, 0, 440, 440);
				cCtx.globalCompositeOperation = "destination-in";
				const mask = cCtx.createRadialGradient(220, 220, 120, 220, 220, 220);
				mask.addColorStop(0, "rgba(255,255,255,1)");
				mask.addColorStop(0.78, "rgba(255,255,255,0.95)");
				mask.addColorStop(1, "rgba(255,255,255,0)");
				cCtx.fillStyle = mask;
				cCtx.fillRect(0, 0, 440, 440);
				ctx.drawImage(crestBox, cx - 220, cy - 220);
			}

			uploadCanvasToTexture(texSets.fantasy.hidden, c);
		}

		// Build Classic Top (Merged Classic Emblem framed cleanly) & Classic Hidden (Tactical Map)
		async function buildClassicTextures() {
			const [frontImg, mapImg, allyImg, spyImg] = await Promise.all([
				loadImage("images_back/main-background.jpg"),
				loadImage("images_back/mission-map.png"),
				loadImage("images_back/token-ally.png"),
				loadImage("images_back/token-axis.png"),
			]);

			// Front canvas: Merged Emblem framed cleanly without cropping
			const topC = document.createElement("canvas");
			topC.width = 1440;
			topC.height = 1080;
			const tContext = topC.getContext("2d");
			tContext.fillStyle = "#0E0D0B";
			tContext.fillRect(0, 0, 1440, 1080);

			if (frontImg) {
				const targetH = 980;
				const scale = targetH / (frontImg.naturalHeight || 1050);
				const drawW = (frontImg.naturalWidth || 750) * scale;
				const drawX = 860 - drawW * 0.5;
				const drawY = (1080 - targetH) * 0.5;

				const feather = document.createElement("canvas");
				feather.width = Math.round(drawW);
				feather.height = Math.round(targetH);
				const fCtx = feather.getContext("2d");
				fCtx.drawImage(frontImg, 0, 0, feather.width, feather.height);
				fCtx.globalCompositeOperation = "destination-in";
				const rad = fCtx.createRadialGradient(
					feather.width * 0.5,
					feather.height * 0.48,
					feather.width * 0.25,
					feather.width * 0.5,
					feather.height * 0.5,
					feather.height * 0.56
				);
				rad.addColorStop(0, "rgba(255,255,255,1)");
				rad.addColorStop(0.76, "rgba(255,255,255,0.85)");
				rad.addColorStop(1, "rgba(255,255,255,0)");
				fCtx.fillStyle = rad;
				fCtx.fillRect(0, 0, feather.width, feather.height);

				tContext.drawImage(feather, drawX, drawY);
			}

			// Subtle tactical crosshair frame around front emblem
			tContext.strokeStyle = "rgba(201, 122, 62, 0.22)";
			tContext.lineWidth = 1;
			tContext.beginPath();
			tContext.arc(860, 495, 330, 0, Math.PI * 2);
			tContext.stroke();

			uploadCanvasToTexture(texSets.classic.top, topC);

			// Hidden canvas: Full Tactical Mission Map + subtle grid & corner emblems
			const hidC = document.createElement("canvas");
			hidC.width = 1440;
			hidC.height = 1080;
			const hCtx = hidC.getContext("2d");
			hCtx.fillStyle = "#161310";
			hCtx.fillRect(0, 0, 1440, 1080);

			if (mapImg) {
				const mw = mapImg.naturalWidth || 600;
				const mh = mapImg.naturalHeight || 400;
				const scale = Math.max(1440 / mw, 1080 / mh);
				const dw = mw * scale;
				const dh = mh * scale;
				hCtx.drawImage(mapImg, (1440 - dw) * 0.5, (1080 - dh) * 0.5, dw, dh);
			}

			// Editorial contrast wash on map
			hCtx.fillStyle = "rgba(17, 16, 14, 0.26)";
			hCtx.fillRect(0, 0, 1440, 1080);

			// Corner tactical tokens
			if (allyImg) {
				hCtx.save();
				hCtx.globalAlpha = 0.82;
				hCtx.drawImage(allyImg, 1180, 140, 96, 96);
				hCtx.restore();
			}
			if (spyImg) {
				hCtx.save();
				hCtx.globalAlpha = 0.82;
				hCtx.drawImage(spyImg, 1288, 140, 96, 96);
				hCtx.restore();
			}

			uploadCanvasToTexture(texSets.classic.hidden, hidC);
		}

		buildFantasyTextures();
		buildClassicTextures();

		const trailCanvas = document.createElement("canvas");
		trailCanvas.width = 256;
		trailCanvas.height = 256;
		const tCtx = trailCanvas.getContext("2d");
		tCtx.fillStyle = "#000";
		tCtx.fillRect(0, 0, 256, 256);

		const uTexTop = gl.getUniformLocation(prog, "uTexTop");
		const uTexHidden = gl.getUniformLocation(prog, "uTexHidden");
		const uTrail = gl.getUniformLocation(prog, "uTrail");
		const uResolution = gl.getUniformLocation(prog, "uResolution");
		const uTopSize = gl.getUniformLocation(prog, "uTopSize");
		const uHiddenSize = gl.getUniformLocation(prog, "uHiddenSize");
		const uTime = gl.getUniformLocation(prog, "uTime");
		const uScrollMix = gl.getUniformLocation(prog, "uScrollMix");
		const uIdleHint = gl.getUniformLocation(prog, "uIdleHint");
		const uRimColor = gl.getUniformLocation(prog, "uRimColor");

		gl.uniform1i(uTexTop, 0);
		gl.uniform1i(uTexHidden, 1);
		gl.uniform1i(uTrail, 2);

		function resizeCanvas() {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const w = Math.max(1, stageEl.clientWidth);
			const h = Math.max(1, stageEl.clientHeight);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(uResolution, w, h);
		}
		resizeCanvas();
		window.addEventListener("resize", resizeCanvas);

		let hasInteracted = false;
		let currX = 0.62;
		let currY = 0.46;
		let prevX = currX;
		let prevY = currY;
		let pointerActive = false;
		let idleHint = 1.0;
		let lastPointerTime = -1e9;
		let autoT = 0;
		let autoInit = false;
		let stageVisible = true;
		if ("IntersectionObserver" in window) {
			new IntersectionObserver((en) => { stageVisible = en[0].isIntersecting; }).observe(stageEl);
		}

		function drawBrushBlob(nx, ny, radiusPx, strength) {
			const cx = nx * 256;
			const cy = ny * 256;
			const grad = tCtx.createRadialGradient(cx, cy, radiusPx * 0.12, cx, cy, radiusPx);
			grad.addColorStop(0, `rgba(255,255,255,${strength})`);
			grad.addColorStop(0.55, `rgba(255,255,255,${strength * 0.45})`);
			grad.addColorStop(1, "rgba(255,255,255,0)");
			tCtx.fillStyle = grad;
			tCtx.beginPath();
			tCtx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
			tCtx.fill();
		}

		function onPointer(e) {
			const rect = stageEl.getBoundingClientRect();
			if (!rect.width || !rect.height) return;
			currX = (e.clientX - rect.left) / rect.width;
			currY = (e.clientY - rect.top) / rect.height;
			if (!hasInteracted) {
				prevX = currX;
				prevY = currY;
				hasInteracted = true;
			}
			pointerActive = true;
			lastPointerTime = performance.now();
		}

		window.addEventListener("pointermove", onPointer, { passive: true });
		window.addEventListener(
			"pointerdown",
			(e) => {
				onPointer(e);
				drawBrushBlob(currX, currY, 44, 0.95);
			},
			{ passive: true }
		);

		window.addEventListener("resistanceThemeChanged", (e) => {
			currentTheme = e?.detail?.theme === "classic" ? "classic" : "fantasy";
			updateLegend(currentTheme);
			// Brief idle pulse so user immediately notices the theme's new hidden layer
			idleHint = 1.0;
			hasInteracted = false;
		});

		let smoothHeroProg = 0;
		let smoothManifestoProg = 0;
		const startTime = performance.now();
		let lastFrame = startTime;
		let rafId = null;

		function clamp01(v) {
			return v < 0 ? 0 : v > 1 ? 1 : v;
		}

		function frame(now) {
			const dt = Math.min((now - lastFrame) / 1000, 0.05);
			lastFrame = now;
			const elapsed = (now - startTime) / 1000;

			if (lenis) lenis.raf(now);

			const trackRect = stickyTrack.getBoundingClientRect();
			const trackScrollable = Math.max(1, trackRect.height - window.innerHeight);
			const targetHero = clamp01(-trackRect.top / trackScrollable);

			const manRect = manifestoEl.getBoundingClientRect();
			const targetMan = clamp01(
				(window.innerHeight * 0.84 - manRect.top) / Math.max(1, window.innerHeight * 0.52)
			);

			smoothHeroProg += (targetHero - smoothHeroProg) * (reducedMotion ? 1 : 1 - Math.pow(0.0005, dt));
			smoothManifestoProg += (targetMan - smoothManifestoProg) * (reducedMotion ? 1 : 1 - Math.pow(0.0005, dt));

			if (!reducedMotion) {
				stageEl.style.transform = `scale(${(1.06 - smoothHeroProg * 0.12).toFixed(4)})`;
				wordEls.forEach((el, idx) => {
					const start = 0.1 + idx * 0.1;
					const p = clamp01((smoothHeroProg - start) / 0.35);
					const eased = 1 - Math.pow(1 - p, 3);
					el.style.transform = `translateY(${((1 - eased) * 110).toFixed(1)}%)`;
				});

				highlightLines.forEach((line, idx) => {
					const bar = line.querySelector(".highlight-bar");
					const txt = line.querySelector(".highlight-text");
					const p = clamp01((smoothManifestoProg - idx * 0.16) / 0.52);
					const pTxt = clamp01((smoothManifestoProg - 0.08 - idx * 0.16) / 0.52);
					if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`;
					if (txt) txt.style.clipPath = `inset(0 ${((1 - pTxt) * 100).toFixed(1)}% 0 0)`;
				});
			}

			if (hasInteracted && idleHint > 0) {
				idleHint = Math.max(0, idleHint - dt * 1.4);
			}

			// Cursor fantasma: sem interação por 1.6s, um traço percorre o plano sozinho
			if (!reducedMotion && now - lastPointerTime > 1600 && stageVisible) {
				autoT += dt;
				const ax = 0.5 + 0.30 * Math.sin(autoT * 0.9) + 0.08 * Math.sin(autoT * 2.3);
				const ay = 0.5 + 0.22 * Math.sin(autoT * 1.3 + 1.2);
				if (!autoInit) { prevX = ax; prevY = ay; autoInit = true; }
				currX = ax;
				currY = ay;
				pointerActive = true;
			} else {
				autoInit = false;
			}

			tCtx.fillStyle = "rgba(0,0,0,0.032)";
			tCtx.fillRect(0, 0, 256, 256);

			if (pointerActive) {
				const dx = currX - prevX;
				const dy = currY - prevY;
				const dist = Math.hypot(dx, dy);
				const steps = Math.min(18, Math.max(1, Math.ceil(dist * 32)));
				const boost = Math.min(1.4, 0.8 + dist * 4.5);
				for (let i = 1; i <= steps; i++) {
					const t = i / steps;
					drawBrushBlob(prevX + dx * t, prevY + dy * t, 28 * boost, 0.42);
				}
				prevX = currX;
				prevY = currY;
				pointerActive = false;
			}

			const activeSet = texSets[currentTheme] || texSets.fantasy;

			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, activeSet.top);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, activeSet.hidden);
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, texTrail);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trailCanvas);

			gl.uniform2f(uTopSize, activeSet.topSize[0], activeSet.topSize[1]);
			gl.uniform2f(uHiddenSize, activeSet.hiddenSize[0], activeSet.hiddenSize[1]);
			gl.uniform1f(uTime, elapsed);
			gl.uniform1f(uScrollMix, smoothHeroProg * (isTouchOnly ? 0.82 : 0.42));
			gl.uniform1f(uIdleHint, idleHint);
			gl.uniform3f(uRimColor, activeSet.rim[0], activeSet.rim[1], activeSet.rim[2]);

			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

			if (!reducedMotion) {
				rafId = requestAnimationFrame(frame);
			}
		}

		rafId = requestAnimationFrame(frame);

		window.addEventListener("pagehide", () => {
			if (rafId) cancelAnimationFrame(rafId);
			if (lenis) lenis.destroy();
		});
	});
})();
