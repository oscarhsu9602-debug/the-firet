// 1. 初始化 DOM 元素與設定
const timerEl = document.getElementById('digital-timer');
const msEl = document.getElementById('ms-timer');
const statusEl = document.getElementById('status-text');
const percentEl = document.getElementById('percent-text');
const startBtn = document.getElementById('ctrl-start');
const abortBtn = document.getElementById('ctrl-abort');
const progressBar = document.querySelector('.progress-bar');

const radius = progressBar.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
progressBar.style.strokeDasharray = `${circumference} ${circumference}`;
progressBar.style.strokeDashoffset = 0;

// 2. 系統變數
const MAX_TIME = 10000;
let remainingTime = MAX_TIME;
let timerId = null;
let lastTickTime = 0;

// 3. Web Audio API 音效引擎
function beep(freq, type, duration) {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.01,
            ctx.currentTime + duration,
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) {
        console.log('Audio context blocked');
    }
}

// 4. 核心高精準度倒數驅動引擎 (毫秒級)
function updateTimer(timestamp) {
    if (!lastTickTime) lastTickTime = timestamp;
    let elapsed = timestamp - lastTickTime;
    lastTickTime = timestamp;

    remainingTime -= elapsed;

    if (remainingTime <= 0) {
        remainingTime = 0;
        render(0);
        finishCounter();
        return;
    }

    render(remainingTime);

    // 每秒計時提示音
    if (
        Math.floor((remainingTime + elapsed) / 1000) >
        Math.floor(remainingTime / 1000)
    ) {
        if (remainingTime < 3000) {
            beep(600, 'square', 0.15); // 最後 3 秒緊急警報
        } else {
            beep(300, 'sine', 0.08); // 平穩倒數音
        }
    }

    timerId = requestAnimationFrame(updateTimer);
}

// 5. 渲染視覺畫面 (圓圈進度、顏色、文字)
function render(time) {
    let seconds = Math.floor(time / 1000);
    let ms = Math.floor((time % 1000) / 10);

    timerEl.innerText = seconds;
    msEl.innerText = '.' + (ms < 10 ? '0' : '') + ms;

    let ratio = time / MAX_TIME;
    let offset = circumference - ratio * circumference;
    progressBar.style.strokeDashoffset = offset;
    percentEl.innerText = Math.round(ratio * 100) + '%';

    // 隨著時間流逝動態調整 UI 配色
    if (ratio > 0.5) {
        document.documentElement.style.setProperty('--theme-color', '#00f2fe');
        document.documentElement.style.setProperty(
            '--theme-glow',
            'rgba(0, 242, 254, 0.4)',
        );
        statusEl.innerText = 'SYSTEM RUNNING';
        statusEl.style.color = '#8e8eaf';
    } else if (ratio > 0.25) {
        document.documentElement.style.setProperty('--theme-color', '#ff9f43');
        document.documentElement.style.setProperty(
            '--theme-glow',
            'rgba(255, 159, 67, 0.4)',
        );
        statusEl.innerText = 'WARNING LOW TIME';
        statusEl.style.color = '#ff9f43';
    } else {
        document.documentElement.style.setProperty('--theme-color', '#ff4757');
        document.documentElement.style.setProperty(
            '--theme-glow',
            'rgba(255, 71, 87, 0.4)',
        );
        statusEl.innerText = 'CRITICAL PHASE';
        statusEl.style.color = '#ff4757';
    }
}

// 6. 核心控制功能 (啟動、中止、重設)
function startTimer() {
    if (timerId) return;
    lastTickTime = 0;
    startBtn.disabled = true;
    abortBtn.disabled = false;
    timerId = requestAnimationFrame(updateTimer);
}

function abortTimer() {
    if (!timerId) return;
    cancelAnimationFrame(timerId);
    timerId = null;
    resetTimer();
}

function resetTimer() {
    remainingTime = MAX_TIME;
    render(MAX_TIME);
    startBtn.disabled = false;
    abortBtn.disabled = true;
}

function finishCounter() {
    cancelAnimationFrame(timerId);
    timerId = null;
    beep(880, 'triangle', 0.4); // 成功達成時的電子嗶聲
    statusEl.innerText = 'MISSION SUCCESS';
    statusEl.style.color = '#2ed573';
    timerEl.innerText = 'GO!';
    msEl.innerText = '';

    startParticles(); // 噴發全螢幕彩帶粒子

    // 停留 3 秒展示 GO! 與噴發特效，隨後自動還原準備下一次啟動
    setTimeout(() => {
        resetTimer();
    }, 3000);
}

// 7. HTML5 Canvas 粒子特效引擎
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function startParticles() {
    particles = [];
    for (let i = 0; i < 100; i++) {
        particles.push({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2 + 50,
            vx: (Math.random() - 0.5) * 15,
            vy: (Math.random() - 0.7) * 18,
            size: Math.random() * 6 + 4,
            color: `hsl(${Math.random() * 360}, 80%, 60%)`,
            alpha: 1,
            gravity: 0.3,
        });
    }
    animateParticles();
}

function animateParticles() {
    if (particles.length === 0) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach((p, index) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= 0.015;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p.alpha <= 0) particles.splice(index, 1);
    });

    requestAnimationFrame(animateParticles);
}

// 8. 綁定按鈕點擊監聽事件
startBtn.addEventListener('click', startTimer);
abortBtn.addEventListener('click', abortTimer);
