'use strict';

/* ---------- settings ---------- */

const recipientName = 'Mom';

/* ---------- clock ----------
   Add ?warp=2027-02-13T20:29:50-05:00 to the address to pretend it is any moment you
   like, such as just before tipoff. Otherwise the page asks the server what time it
   really is, and if the device disagrees by more than a minute and a half the server wins. */

const warpTime = Date.parse(new URLSearchParams(window.location.search).get('warp') || '');
const clockTolerance = 90000;
let clockShift = Number.isNaN(warpTime) ? 0 : warpTime - Date.now();

function now() {
    return Date.now() + clockShift;
}

async function syncClock() {
    if (!Number.isNaN(warpTime) || !window.location.protocol.startsWith('http')) {
        return;
    }
    try {
        const sentAt = Date.now();
        const response = await fetch(`${window.location.pathname}?clock=${sentAt}`, { method: 'HEAD', cache: 'no-store' });
        const receivedAt = Date.now();
        const serverTime = Date.parse(response.headers.get('date') || '');
        const difference = serverTime + 500 - (sentAt + receivedAt) / 2;
        if (Math.abs(difference) > clockTolerance) {
            clockShift = difference;
        }
    } catch (networkError) {
        // No answer. The device clock is good enough for a countdown.
    }
}

/* ---------- helpers ---------- */

function wait(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function randomBetween(low, high) {
    return low + Math.random() * (high - low);
}

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- saved state ---------- */

// Written by the Christmas Eve page: her guesses, and whether she turned the sound off.
function readStore(key, fallbackValue) {
    try {
        const savedText = window.localStorage.getItem(`gift:${key}`);
        return savedText === null ? fallbackValue : JSON.parse(savedText);
    } catch (storageError) {
        return fallbackValue;
    }
}

/* ---------- elements ---------- */

const mysteryElement = document.getElementById('mystery');
const presentElement = document.getElementById('present');
const flashElement = document.getElementById('flash');
const stageElement = document.getElementById('stage');
const giftContainer = document.getElementById('gift');

function restartAnimation(element, className) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
}

/* ---------- snow ---------- */

function createSnow(canvas) {
    const drawing = canvas.getContext('2d');
    let flakes = [];
    let frameRequest = null;
    let canvasWidth = 0;
    let canvasHeight = 0;

    function makeFlake(startAnywhere) {
        const depth = Math.random();
        return {
            x: Math.random() * canvasWidth,
            y: startAnywhere ? Math.random() * canvasHeight : -10,
            radius: 0.8 + depth * 2.6,
            fallSpeed: 0.25 + depth * 0.95,
            swayWidth: 0.3 + Math.random() * 0.9,
            swayPhase: Math.random() * Math.PI * 2,
            opacity: 0.25 + depth * 0.6
        };
    }

    function resize() {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvasWidth = canvas.clientWidth;
        canvasHeight = canvas.clientHeight;
        canvas.width = canvasWidth * pixelRatio;
        canvas.height = canvasHeight * pixelRatio;
        drawing.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        const flakeCount = Math.min(170, Math.round((canvasWidth * canvasHeight) / 9000));
        flakes = Array.from({ length: flakeCount }, () => makeFlake(true));
        draw();
    }

    function draw() {
        drawing.clearRect(0, 0, canvasWidth, canvasHeight);
        drawing.fillStyle = '#ffffff';
        flakes.forEach((flake) => {
            drawing.globalAlpha = flake.opacity;
            drawing.beginPath();
            drawing.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
            drawing.fill();
        });
        drawing.globalAlpha = 1;
    }

    function step() {
        flakes.forEach((flake, flakeIndex) => {
            flake.swayPhase += 0.012;
            flake.y += flake.fallSpeed;
            flake.x += Math.sin(flake.swayPhase) * flake.swayWidth * 0.4;
            if (flake.y > canvasHeight + 10) {
                flakes[flakeIndex] = makeFlake(false);
            }
        });
        draw();
        frameRequest = window.requestAnimationFrame(step);
    }

    function start() {
        if (frameRequest === null && !prefersReducedMotion) {
            frameRequest = window.requestAnimationFrame(step);
        }
    }

    function stop() {
        window.cancelAnimationFrame(frameRequest);
        frameRequest = null;
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stop();
        } else if (!mysteryElement.hidden) {
            start();
        }
    });

    resize();
    return { start, stop, resize };
}

const snow = createSnow(document.getElementById('snow'));

/* ---------- string lights ---------- */

const lightColors = ['#ff4d5e', '#ffd24a', '#3fd68b', '#5aa9ff', '#fff3d1'];
const svgNamespace = 'http://www.w3.org/2000/svg';

function makeSvgElement(tagName, attributes) {
    const svgElement = document.createElementNS(svgNamespace, tagName);
    Object.keys(attributes).forEach((attributeName) => {
        svgElement.setAttribute(attributeName, attributes[attributeName]);
    });
    return svgElement;
}

function buildLights() {
    const lightsElement = document.getElementById('lights');
    const stringWidth = lightsElement.clientWidth;
    const stringHeight = 84;
    const swagCount = Math.max(2, Math.round(stringWidth / 300));
    const swagWidth = stringWidth / swagCount;
    const anchorHeight = 6;
    const dipHeight = stringWidth < 700 ? 58 : 70;
    const bulbsPerSwag = stringWidth < 700 ? 4 : 5;

    lightsElement.replaceChildren();
    lightsElement.setAttribute('viewBox', `0 0 ${stringWidth} ${stringHeight}`);

    const gradientHolder = makeSvgElement('defs', {});
    lightColors.forEach((lightColor, colorIndex) => {
        const glowGradient = makeSvgElement('radialGradient', { id: `lightGlow${colorIndex}` });
        glowGradient.appendChild(makeSvgElement('stop', { offset: '0', 'stop-color': lightColor, 'stop-opacity': '0.6' }));
        glowGradient.appendChild(makeSvgElement('stop', { offset: '1', 'stop-color': lightColor, 'stop-opacity': '0' }));
        gradientHolder.appendChild(glowGradient);
    });
    lightsElement.appendChild(gradientHolder);

    let wirePath = `M 0 ${anchorHeight}`;
    let bulbNumber = 0;

    for (let swagIndex = 0; swagIndex < swagCount; swagIndex += 1) {
        const swagStart = swagIndex * swagWidth;
        const swagEnd = swagStart + swagWidth;
        const swagMiddle = swagStart + swagWidth / 2;
        wirePath += ` Q ${swagMiddle} ${dipHeight} ${swagEnd} ${anchorHeight}`;

        for (let bulbIndex = 0; bulbIndex < bulbsPerSwag; bulbIndex += 1) {
            const position = (bulbIndex + 0.5) / bulbsPerSwag;
            const bulbX = swagStart + position * swagWidth;
            const bulbY = (1 - position) * (1 - position) * anchorHeight
                + 2 * (1 - position) * position * dipHeight
                + position * position * anchorHeight;
            const colorIndex = bulbNumber % lightColors.length;

            const bulbGroup = makeSvgElement('g', { class: 'bulb' });
            bulbGroup.style.animationDelay = `${(-Math.random() * 3.2).toFixed(2)}s`;
            bulbGroup.style.animationDuration = `${(2.4 + Math.random() * 2.2).toFixed(2)}s`;
            bulbGroup.appendChild(makeSvgElement('circle', { cx: bulbX, cy: bulbY + 11, r: 20, fill: `url(#lightGlow${colorIndex})` }));
            bulbGroup.appendChild(makeSvgElement('ellipse', { cx: bulbX, cy: bulbY + 11, rx: 4.6, ry: 7, fill: lightColors[colorIndex] }));
            lightsElement.appendChild(bulbGroup);
            lightsElement.appendChild(makeSvgElement('rect', { class: 'cap', x: bulbX - 2.6, y: bulbY, width: 5.2, height: 5, rx: 1 }));
            bulbNumber += 1;
        }
    }

    lightsElement.insertBefore(makeSvgElement('path', { class: 'wire', d: wirePath }), lightsElement.children[1]);
}

let lightsResizeTimer = null;
window.addEventListener('resize', () => {
    clearTimeout(lightsResizeTimer);
    lightsResizeTimer = setTimeout(buildLights, 150);
});

/* ---------- confetti ---------- */

function createConfetti(canvas) {
    const drawing = canvas.getContext('2d');
    let pieces = [];
    let frameRequest = null;
    let canvasWidth = 0;
    let canvasHeight = 0;

    function resize() {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvasWidth = window.innerWidth;
        canvasHeight = window.innerHeight;
        canvas.width = canvasWidth * pixelRatio;
        canvas.height = canvasHeight * pixelRatio;
        drawing.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    function step() {
        drawing.clearRect(0, 0, canvasWidth, canvasHeight);
        pieces = pieces.filter((piece) => piece.y < canvasHeight + 40 && piece.life > 0);

        pieces.forEach((piece) => {
            piece.velocityX *= 0.985;
            piece.velocityY = piece.velocityY * 0.985 + 0.3;
            piece.x += piece.velocityX + Math.sin(piece.flutter) * 1.2;
            piece.y += piece.velocityY;
            piece.flutter += piece.flutterSpeed;
            piece.rotation += piece.spin;
            piece.life -= 1;

            drawing.save();
            drawing.translate(piece.x, piece.y);
            drawing.rotate(piece.rotation);
            drawing.globalAlpha = Math.min(1, piece.life / 40);
            drawing.fillStyle = piece.color;
            const squash = Math.cos(piece.flutter);
            if (piece.isRound) {
                drawing.beginPath();
                drawing.ellipse(0, 0, piece.size / 2, Math.abs(squash) * piece.size / 2 + 0.5, 0, 0, Math.PI * 2);
                drawing.fill();
            } else {
                drawing.fillRect(-piece.size / 2, -piece.size * 0.3 * squash, piece.size, piece.size * 0.6 * squash);
            }
            drawing.restore();
        });

        if (pieces.length > 0) {
            frameRequest = window.requestAnimationFrame(step);
        } else {
            frameRequest = null;
            drawing.clearRect(0, 0, canvasWidth, canvasHeight);
        }
    }

    function addPiece(x, y, velocityX, velocityY, colors) {
        pieces.push({
            x,
            y,
            velocityX,
            velocityY,
            color: pickRandom(colors),
            size: randomBetween(7, 15),
            isRound: Math.random() < 0.25,
            rotation: Math.random() * Math.PI * 2,
            spin: randomBetween(-0.25, 0.25),
            flutter: Math.random() * Math.PI * 2,
            flutterSpeed: randomBetween(0.08, 0.22),
            life: randomBetween(170, 300)
        });
        if (frameRequest === null) {
            frameRequest = window.requestAnimationFrame(step);
        }
    }

    // x and y are fractions of the screen (0 to 1). angle is in degrees, -90 is straight up.
    function burst({ x = 0.5, y = 0.5, count = 140, colors, angle = -90, spread = 120, power = 17 }) {
        if (prefersReducedMotion) {
            return;
        }
        const pieceCount = Math.round(count * Math.min(1, Math.max(0.5, canvasWidth / 1100)));
        for (let pieceIndex = 0; pieceIndex < pieceCount; pieceIndex += 1) {
            const direction = (angle + randomBetween(-spread / 2, spread / 2)) * Math.PI / 180;
            const speed = power * randomBetween(0.35, 1);
            addPiece(x * canvasWidth, y * canvasHeight, Math.cos(direction) * speed, Math.sin(direction) * speed, colors);
        }
    }

    function shower({ count = 160, colors, duration = 2200 }) {
        if (prefersReducedMotion) {
            return;
        }
        const startedAt = performance.now();
        let dropped = 0;
        function drop() {
            const progress = Math.min(1, (performance.now() - startedAt) / duration);
            const shouldHaveDropped = Math.floor(progress * count);
            while (dropped < shouldHaveDropped) {
                addPiece(Math.random() * canvasWidth, -20, randomBetween(-2, 2), randomBetween(1, 5), colors);
                dropped += 1;
            }
            if (progress < 1) {
                window.requestAnimationFrame(drop);
            }
        }
        drop();
    }

    function clear() {
        pieces = [];
    }

    window.addEventListener('resize', resize);
    resize();
    return { burst, shower, clear };
}

const confetti = createConfetti(document.getElementById('confetti'));
const christmasColors = ['#ffc72c', '#ffe08a', '#e8324f', '#b3122f', '#3fd68b', '#fffaf0'];

/* ---------- sound ---------- */

function createSound() {
    let audioContext = null;
    let masterVolume = null;
    const isEnabled = readStore('sound', true);
    let isResuming = false;

    // Browsers only allow sound after a tap or key press, so this is called from those.
    function unlock() {
        if (!isEnabled) {
            return;
        }
        if (!audioContext) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                return;
            }
            audioContext = new AudioContextClass();
            masterVolume = audioContext.createGain();
            masterVolume.gain.value = 0.55;
            masterVolume.connect(audioContext.destination);
        }
        if (audioContext.state === 'suspended' && !isResuming) {
            isResuming = true;
            const stopResuming = () => {
                isResuming = false;
            };
            audioContext.resume().then(stopResuming, stopResuming);
        }
    }

    function canPlay() {
        return Boolean(isEnabled && audioContext && (audioContext.state === 'running' || isResuming));
    }

    function playTone({ frequency, endFrequency, delay = 0, duration = 0.3, type = 'sine', volume = 0.25, attack = 0.006 }) {
        const startTime = audioContext.currentTime + delay;
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, startTime);
        if (endFrequency) {
            oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
        }
        envelope.gain.setValueAtTime(0.0001, startTime);
        envelope.gain.exponentialRampToValueAtTime(volume, startTime + attack);
        envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        oscillator.connect(envelope);
        envelope.connect(masterVolume);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration + 0.05);
    }

    function playNoise({ delay = 0, duration = 0.2, volume = 0.2, filterType = 'bandpass', filterFrequency = 3000 }) {
        const startTime = audioContext.currentTime + delay;
        const sampleCount = Math.ceil(audioContext.sampleRate * duration);
        const noiseBuffer = audioContext.createBuffer(1, sampleCount, audioContext.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
            samples[sampleIndex] = Math.random() * 2 - 1;
        }
        const source = audioContext.createBufferSource();
        const filter = audioContext.createBiquadFilter();
        const envelope = audioContext.createGain();
        source.buffer = noiseBuffer;
        filter.type = filterType;
        filter.frequency.value = filterFrequency;
        envelope.gain.setValueAtTime(volume, startTime);
        envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        source.connect(filter);
        filter.connect(envelope);
        envelope.connect(masterVolume);
        source.start(startTime);
    }

    function playBell(frequency, delay, length) {
        playTone({ frequency, delay, duration: length, volume: 0.22 });
        playTone({ frequency: frequency * 2, delay, duration: length * 0.7, volume: 0.09 });
        playTone({ frequency: frequency * 3.01, delay, duration: length * 0.4, volume: 0.045 });
        playNoise({ delay, duration: 0.05, volume: 0.05, filterType: 'highpass', filterFrequency: 6500 });
    }

    const sounds = {
        thud() {
            playTone({ frequency: 130, endFrequency: 55, duration: 0.18, volume: 0.4 });
            playNoise({ duration: 0.08, volume: 0.14, filterType: 'lowpass', filterFrequency: 900 });
        },
        chime() {
            playBell(523.25, 0, 2.4);
            playBell(659.25, 0.05, 2.2);
            playBell(783.99, 0.1, 2.6);
        },
        // The opening phrase of "Jingle Bells" on sleigh bells.
        jingle() {
            const noteE = 659.25;
            const noteG = 783.99;
            const noteC = 523.25;
            const noteD = 587.33;
            const beat = 0.21;
            [
                [noteE, 0, 0.4], [noteE, 1, 0.4], [noteE, 2, 0.7],
                [noteE, 4, 0.4], [noteE, 5, 0.4], [noteE, 6, 0.7],
                [noteE, 8, 0.4], [noteG, 9, 0.4], [noteC, 10, 0.5], [noteD, 11, 0.4],
                [noteE, 12, 1.6]
            ].forEach(([frequency, beatNumber, length]) => playBell(frequency, beatNumber * beat, length));
        },
        boom() {
            playTone({ frequency: 150, endFrequency: 36, duration: 0.9, volume: 0.6 });
            playNoise({ duration: 0.7, volume: 0.3, filterType: 'lowpass', filterFrequency: 1400 });
            playNoise({ delay: 0.05, duration: 1.4, volume: 0.08, filterType: 'highpass', filterFrequency: 5000 });
        },
        sparkle() {
            [1318.5, 1568, 2093, 2637].forEach((frequency, noteIndex) => {
                playTone({ frequency, delay: noteIndex * 0.07, duration: 0.5, volume: 0.1 });
            });
        },
        // Building blocks for reveal.js.
        tones(toneList) {
            toneList.forEach(playTone);
        }
    };

    const player = { unlock };
    Object.keys(sounds).forEach((soundName) => {
        player[soundName] = (...soundArguments) => {
            if (canPlay()) {
                sounds[soundName](...soundArguments);
            }
        };
    });

    return player;
}

const sound = createSound();

/* ---------- the game countdown (the page itself) ---------- */

let giftHandle = null;

function mountGift() {
    giftHandle = window.Gift.mount(giftContainer, {
        now,
        recipient: recipientName,
        guesses: readStore('guesses', []),
        onReplay: replayUnwrapping
    });
}

/* ---------- replaying the unwrapping ---------- */

let isReplaying = false;

async function replayUnwrapping() {
    if (isReplaying) {
        return;
    }
    isReplaying = true;

    giftHandle.destroy();
    giftContainer.classList.remove('is-visible');
    giftContainer.hidden = true;

    // Snow and lights are drawn to fit, so they need the box scene on screen first.
    mysteryElement.hidden = false;
    snow.resize();
    snow.start();
    buildLights();

    try {
        await playUnwrapping();
    } finally {
        await returnToGift();
        isReplaying = false;
    }
}

async function playUnwrapping() {
    sound.unlock();
    sound.jingle();
    await wait(prefersReducedMotion ? 300 : 1500);

    presentElement.classList.add('is-open');
    restartAnimation(flashElement, 'is-on');
    sound.boom();
    confetti.burst({ x: 0.5, y: 0.5, count: 240, colors: christmasColors, spread: 150, power: 22 });
    await wait(prefersReducedMotion ? 400 : 1700);

    stageElement.hidden = false;
    void stageElement.offsetWidth;
    stageElement.classList.add('is-visible');

    await window.Reveal.play({
        stage: stageElement,
        recipient: recipientName,
        confetti,
        sound,
        reducedMotion: prefersReducedMotion
    });
}

// Fades the game countdown back in over the cutscene, then clears the cutscene away.
async function returnToGift() {
    giftContainer.hidden = false;
    mountGift();
    void giftContainer.offsetWidth;
    giftContainer.classList.add('is-visible');
    await wait(1300);
    snow.stop();
    mysteryElement.hidden = true;
    presentElement.classList.remove('is-open');
    stageElement.classList.remove('is-visible');
    stageElement.hidden = true;
    stageElement.replaceChildren();
}

/* ---------- start ---------- */

mountGift();
syncClock();
