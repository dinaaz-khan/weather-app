const $  = id => document.getElementById(id);
const sh = id => $(id)?.classList.remove('hidden');
const hd = id => $(id)?.classList.add('hidden');
const tx = (id, v) => { const e=$(id); if(e) e.textContent = v; };
const ht = (id, v) => { const e=$(id); if(e) e.innerHTML   = v; };

function tick() {
    const n = new Date();
    const t = n.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const d = n.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    $('clock').innerHTML = `<strong>${t}</strong><br><span>${d}</span>`;
}
tick(); setInterval(tick, 1000);

function applyTheme(cond, isDay) {
    const c = cond.toLowerCase();
    let cls = 't-night';
    if (!isDay)                                                           cls = 't-night';
    else if (c.includes('sunny') || c.includes('clear'))                  cls = 't-sunny';
    else if (c.includes('cloud') || c.includes('overcast'))               cls = 't-cloudy';
    else if (c.includes('rain')  || c.includes('drizzle'))                cls = 't-rain';
    else if (c.includes('snow')  || c.includes('blizzard'))               cls = 't-snow';
    else if (c.includes('thunder')|| c.includes('storm'))                 cls = 't-storm';
    else if (c.includes('fog')   || c.includes('mist') || c.includes('haze')) cls = 't-fog';
    document.body.className = cls;
}

const AQI_MAP = {
    1: ['Good',     '#4ade80'],
    2: ['Fair',     '#facc15'],
    3: ['Moderate', '#fb923c'],
    4: ['Poor',     '#f87171'],
    5: ['V. Poor',  '#c084fc'],
};

function aqiHTML(idx) {
    const a = AQI_MAP[idx];
    if (!a) return '—';
    return `<span style="color:${a[1]};margin-right:4px">●</span>${a[0]}`;
}

function uvText(v) {
    if (v == null) return '—';
    return v <= 2 ? `UV ${v} · Low`
         : v <= 5 ? `UV ${v} · Mod`
         : v <= 7 ? `UV ${v} · High`
         : v <= 10? `UV ${v} · V.High`
         :           `UV ${v} · Extreme`;
}

let toastTimer;
function showError(msg) {
    tx('errorMsg', msg);
    sh('errorToast');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => hd('errorToast'), 4000);
}

function quickSearch(city) {
    $('city').value = city;
    getWeather();
}

let abortController = null;

async function getWeather() {
    const city = $('city').value.trim();
    if (!city) return;

    if (abortController) abortController.abort();
    abortController = new AbortController();

    hd('welcome');
    hd('weather');
    hd('errorToast');
    sh('loader');

    const KEY = '1e2e6dac32e542558ec15720262003';
    const url = `https://api.weatherapi.com/v1/current.json?key=${KEY}&q=${encodeURIComponent(city)}&aqi=yes`;

    try {
        const res = await fetch(url, { signal: abortController.signal });
        if (!res.ok) throw new Error();

        const d   = await res.json();
        const loc = d.location;
        const cur = d.current;
        const isDay = cur.is_day === 1;

        tx('cityName',  `${loc.name}, ${loc.country}`);
        tx('localTime', fmtTime(loc.localtime));

        const ico = $('icon');
        ico.src = 'https:' + cur.condition.icon.replace('64x64', '128x128');
        ico.alt = cur.condition.text;

        tx('temp',      `${Math.round(cur.temp_c)}°`);
        tx('condition', cur.condition.text);
        tx('feels',     `Feels like ${Math.round(cur.feelslike_c)}°C`);

        const dayBadge = $('dayBadge');
        dayBadge.textContent = isDay ? '☀ Daytime' : '🌙 Nighttime';
        dayBadge.className   = 'badge-pill ' + (isDay ? 'day' : 'night');

        tx('uvBadge',  uvText(cur.uv));
        $('uvBadge').className = 'badge-pill';

        const aqiVal = cur.air_quality?.['us-epa-index'];
        ht('aqiBadge', aqiVal ? 'AQ · ' + aqiHTML(aqiVal) : '');
        $('aqiBadge').className = 'badge-pill';

        tx('humidity',   `${cur.humidity}%`);
        tx('wind',       `${cur.wind_kph} km/h`);
        tx('visibility', `${cur.vis_km} km`);
        tx('pressure',   `${cur.pressure_mb} mb`);

        applyTheme(cur.condition.text, isDay);

        hd('loader');
        sh('weather');

    } catch (err) {
        if (err.name === 'AbortError') return;
        hd('loader');
        sh('welcome');
        showError('City not found — please check spelling and try again.');
    }
}

function fmtTime(raw) {
    const [dp, tp] = raw.split(' ');
    const [y,m,dd] = dp.split('-');
    const [h,min]  = tp.split(':');
    return new Date(y, m-1, dd, h, min).toLocaleString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}