/* ═══════════════════════════════════════════════════════
   Weather Forecast App — Client-side JavaScript
   Calls the local Express API and renders the UI
   ═══════════════════════════════════════════════════════ */

'use strict';

// ─── DOM references ───────────────────────────────────────────────────────
const searchForm      = document.getElementById('searchForm');
const cityInput       = document.getElementById('cityInput');
const unitToggle      = document.getElementById('unitToggle');
const errorBanner     = document.getElementById('errorBanner');
const errorText       = document.getElementById('errorText');
const loadingEl       = document.getElementById('loading');
const currentWeather  = document.getElementById('currentWeather');
const forecastSection = document.getElementById('forecastSection');

// Current-weather fields
const elCityName    = document.getElementById('cityName');
const elUpdatedAt   = document.getElementById('updatedAt');
const elIcon        = document.getElementById('weatherIconWrap');
const elTemperature = document.getElementById('temperature');
const elDescription = document.getElementById('description');
const elHumidity    = document.getElementById('humidity');
const elWindspeed   = document.getElementById('windspeed');

// Forecast
const forecastGrid    = document.getElementById('forecastGrid');
const carouselPrev    = document.getElementById('carouselPrev');
const carouselNext    = document.getElementById('carouselNext');
const carouselDots    = document.getElementById('carouselDots');

// Search button (for loading-guard)
const searchBtn       = searchForm.querySelector('.search-btn');

// ─── State ────────────────────────────────────────────────────────────────
let currentCity   = 'Bangkok';
let currentUnit   = 'c';
let activeCardIdx = 0;

// ─── Weather-code → emoji map ─────────────────────────────────────────────
const weatherEmoji = {
  'Clear sky':         '☀️',
  'Mainly clear':      '🌤️',
  'Partly cloudy':     '⛅',
  'Overcast':          '☁️',
  'Foggy':             '🌫️',
  'Icy fog':           '🌫️',
  'Light drizzle':     '🌦️',
  'Moderate drizzle':  '🌦️',
  'Dense drizzle':     '🌧️',
  'Slight rain':       '🌧️',
  'Moderate rain':     '🌧️',
  'Heavy rain':        '⛈️',
  'Slight snow':       '🌨️',
  'Moderate snow':     '❄️',
  'Heavy snow':        '❄️',
  'Snow grains':       '🌨️',
  'Slight showers':    '🌦️',
  'Moderate showers':  '🌧️',
  'Violent showers':   '⛈️',
  'Thunderstorm':      '⛈️',
};

function getEmoji(description) {
  return weatherEmoji[description] ?? '🌡️';
}

// ─── Helpers ──────────────────────────────────────────────────────────────
function showLoading()  { loadingEl.classList.remove('hidden'); searchBtn.disabled = true;  }
function hideLoading()  { loadingEl.classList.add('hidden');    searchBtn.disabled = false; }

function showError(msg) {
  errorText.textContent = msg;
  errorBanner.classList.remove('hidden');
}
function hideError() {
  errorBanner.classList.add('hidden');
}

function show(el)  { el.classList.remove('hidden'); }
function hide(el)  { el.classList.add('hidden'); }

function formatDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString.replace('T', ' '));
  return d.toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatForecastDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

// ─── API calls ────────────────────────────────────────────────────────────
async function fetchCurrentWeather(city, unit) {
  const res = await fetch(`/weather/${encodeURIComponent(city)}?unit=${unit}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchForecast(city, unit) {
  const res = await fetch(`/forecast/${encodeURIComponent(city)}?unit=${unit}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Carousel helpers ────────────────────────────────────────────────────
function scrollToCard(idx) {
  const card = forecastGrid.children[idx];
  if (!card) return;
  // Start-aligned: scroll so card's left edge aligns with container's left edge
  forecastGrid.scrollTo({ left: card.offsetLeft, behavior: 'smooth' });
}

function updateDots(idx) {
  Array.from(carouselDots.children).forEach((dot, i) =>
    dot.classList.toggle('active', i === idx)
  );
}

function updateArrows(idx, total) {
  carouselPrev.disabled = idx === 0;
  carouselNext.disabled = idx === total - 1;
}

function setupCarousel(total) {
  activeCardIdx = 0;

  // Build dot indicators
  carouselDots.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('button');
    dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', `Go to day ${i + 1}`);
    dot.addEventListener('click', () => {
      activeCardIdx = i;
      scrollToCard(i);
      updateDots(i);
      updateArrows(i, total);
    });
    carouselDots.appendChild(dot);
  }

  // Arrow buttons
  carouselPrev.onclick = () => {
    if (activeCardIdx > 0) {
      activeCardIdx--;
      scrollToCard(activeCardIdx);
      updateDots(activeCardIdx);
      updateArrows(activeCardIdx, total);
    }
  };
  carouselNext.onclick = () => {
    if (activeCardIdx < total - 1) {
      activeCardIdx++;
      scrollToCard(activeCardIdx);
      updateDots(activeCardIdx);
      updateArrows(activeCardIdx, total);
    }
  };

  // Scroll-spy: update active dot + arrows as user swipes
  forecastGrid.addEventListener('scroll', () => {
    const scrollLeft = forecastGrid.scrollLeft;
    let closest = 0, minDist = Infinity;
    Array.from(forecastGrid.children).forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - scrollLeft);
      if (dist < minDist) { minDist = dist; closest = i; }
    });
    if (closest !== activeCardIdx) {
      activeCardIdx = closest;
      updateDots(closest);
      updateArrows(closest, total);
    }
  }, { passive: true });

  // Reset scroll to first card
  forecastGrid.scrollLeft = 0;
  updateArrows(0, total);
}

// ─── Render functions ─────────────────────────────────────────────────────
function renderCurrentWeather(data) {
  elCityName.textContent    = data.city;
  elUpdatedAt.textContent   = `Updated: ${formatDate(data.updatedAt)}`;
  elIcon.textContent        = getEmoji(data.weatherDescription);
  elTemperature.textContent = data.temperature;
  elDescription.textContent = data.weatherDescription;
  elHumidity.textContent    = data.humidity;
  elWindspeed.textContent   = data.windspeed;
  show(currentWeather);
}

function renderForecast(data) {
  forecastGrid.innerHTML = '';

  if (!data.forecast || data.forecast.length === 0) {
    forecastGrid.innerHTML = '<p class="forecast-empty">No forecast data available.</p>';
    show(forecastSection);
    return;
  }

  data.forecast.forEach((day, idx) => {
    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.style.animationDelay = `${idx * 0.06}s`;
    card.innerHTML = `
      <div class="forecast-date">${formatForecastDate(day.date)}</div>
      <span class="forecast-icon">${getEmoji(day.description)}</span>
      <div class="forecast-desc">${day.description}</div>
      <div class="forecast-temps">
        <span class="temp-max">${day.tempMax}</span>
        <span class="temp-min">${day.tempMin}</span>
      </div>
    `;
    forecastGrid.appendChild(card);
  });

  show(forecastSection);
  // Defer until cards are painted so offsetLeft values are correct
  requestAnimationFrame(() => setupCarousel(data.forecast.length));
}

// ─── Main load function ───────────────────────────────────────────────────
async function loadWeather(city, unit) {
  hideError();
  hide(currentWeather);
  hide(forecastSection);
  showLoading();

  try {
    const [weather, forecast] = await Promise.all([
      fetchCurrentWeather(city, unit),
      fetchForecast(city, unit),
    ]);
    renderCurrentWeather(weather);
    renderForecast(forecast);
  } catch (err) {
    showError(err.message);
  } finally {
    hideLoading();
  }
}

// ─── Event Listeners ──────────────────────────────────────────────────────
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;
  if (city.length < 2) {
    showError('City name must be at least 2 characters.');
    return;
  }
  if (/^\d+$/.test(city)) {
    showError('Please enter a valid city name, not just numbers.');
    return;
  }
  hideError();
  currentCity = city;
  loadWeather(currentCity, currentUnit);
});

unitToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('.unit-btn');
  if (!btn) return;

  const unit = btn.dataset.unit;
  if (unit === currentUnit) return;

  currentUnit = unit;
  unitToggle.querySelectorAll('.unit-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  // Reload with new unit only if a city has been searched
  if (currentCity) {
    loadWeather(currentCity, currentUnit);
  }
});

// ─── Initial load ─────────────────────────────────────────────────────────
cityInput.value = currentCity;
cityInput.focus();
loadWeather(currentCity, currentUnit);
