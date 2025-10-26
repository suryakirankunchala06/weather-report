const apiKey = 'fe9b1309d6a0b2ee2dd8f7d9f7e38d00';

const searchBtn = document.getElementById('searchBtn');
const cityInput = document.getElementById('cityInput');
const weatherDisplay = document.getElementById('weatherDisplay');
const locBtn = document.getElementById('locBtn');
const recentCitiesDropdown = document.getElementById('recentCities');
const errorMsgDiv = document.getElementById('errorMsg');
let recentCities = JSON.parse(localStorage.getItem('recentCities')) || [];
let currentUnit = 'C';


function updateRecentCities() {
  if (recentCities.length === 0) {
    recentCitiesDropdown.hidden = true;
    return;
  }
  recentCitiesDropdown.hidden = false;
  recentCitiesDropdown.innerHTML = `<option value="">Recently searched cities</option>`;
  recentCities.forEach(city => {
    const opt = document.createElement('option');
    opt.value = city;
    opt.textContent = city;
    recentCitiesDropdown.appendChild(opt);
  });
}

function saveRecentCity(city) {
  if (!recentCities.includes(city)) {
    recentCities.unshift(city);
    if (recentCities.length > 5) recentCities.pop();
    localStorage.setItem('recentCities', JSON.stringify(recentCities));
  }
  updateRecentCities();
}


function showError(msg) {
  errorMsgDiv.textContent = msg;
  errorMsgDiv.classList.remove('hidden');
  setTimeout(() => errorMsgDiv.classList.add('hidden'), 3000);
}


function convertTemp(tempC, unit) {
  return unit === 'F' ? (tempC * 9 / 5 + 32).toFixed(1) : tempC.toFixed(1);
}
function getUnitSymbol() {
  return currentUnit === 'F' ? '°F' : '°C';
}


function setBackground(condition) {
  document.body.classList.remove('sunny', 'cloudy', 'rainy', 'snowy');
  switch (condition.toLowerCase()) {
    case 'clear':
      document.body.classList.add('sunny');
      break;
    case 'clouds':
      document.body.classList.add('cloudy');
      break;
    case 'rain':
    case 'drizzle':
      document.body.classList.add('rainy');
      break;
    case 'snow':
      document.body.classList.add('snowy');
      break;
  }
}


async function fetchWeather(city) {
const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`);
  if (!res.ok) throw new Error('City not found');
  return await res.json();
}


async function fetchForecast(city) {
  const res = await fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=metric`);
  if (!res.ok) throw new Error('Unable to fetch forecast');
  return await res.json();
}


function displayWeather(data) {
  setBackground(data.weather[0].main);
  
  const temp = convertTemp(data.main.temp, currentUnit);
  const symbol = getUnitSymbol();
  const alert = data.main.temp > 40 ? `<p class="text-red-600 font-bold mt-2 animate-pulse">🔥 Extreme Heat Alert!</p>` : '';

  weatherDisplay.innerHTML = `
    <div class="bg-indigo-700 bg-opacity-40 p-5 rounded-lg shadow-md text-center">
      <h2 class="text-2xl font-semibold">${data.name}, ${data.sys.country}</h2>
      <p class="text-5xl font-extrabold">${temp}${symbol}</p>
      <p class="capitalize text-lg">${data.weather[0].description}</p>
      <p>Humidity: ${data.main.humidity}%</p>
      <p>Wind Speed: ${data.wind.speed} m/s</p>
      ${alert}
    </div>
    <div id="forecast"></div>
  `;
}


function displayForecast(data) {
  const forecastDiv = document.getElementById('forecast');
  const filtered = data.list.filter(item => item.dt_txt.includes('12:00:00'));
  forecastDiv.innerHTML = `<div class="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4">
    ${filtered.map(day => {
      const date = new Date(day.dt * 1000);
      const weekday = date.toLocaleDateString(undefined, { weekday: 'short' });
      return `
        <div class="bg-indigo-800 bg-opacity-50 rounded p-3 text-center">
          <h3>${weekday}</h3>
          <img src="<https://openweathermap.org/img/wn/${day.weather>[0].icon}.png" alt="">
          <p>${Math.round(day.main.temp)}°C</p>
          <p class="text-sm capitalize">${day.weather[0].description}</p>
          <p>💧 ${day.main.humidity}%</p>
          <p>🌬 ${day.wind.speed} m/s</p>
        </div>`;
    }).join('')}
  </div>`;
}


searchBtn.addEventListener('click', async () => {
  const city = cityInput.value.trim();
  if (!city) return showError('Please enter a city name.');
  try {
    const data = await fetchWeather(city);
    displayWeather(data);
    saveRecentCity(data.name);
    const forecast = await fetchForecast(city);
    displayForecast(forecast);
  } catch (err) {
    showError(err.message);
  }
});


locBtn.addEventListener('click', () => {
  if (!navigator.geolocation) return showError('Geolocation not supported.');
  navigator.geolocation.getCurrentPosition(async position => {
    try {
      const { latitude, longitude } = position.coords;
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`);
      if (!res.ok) throw new Error('Location not found.');
      const data = await res.json();
      displayWeather(data);
      saveRecentCity(data.name);
      const forecast = await fetchForecast(data.name);
      displayForecast(forecast);
    } catch (err) {
      showError(err.message);
    }
  }, () => showError('Location access denied.'));
});


recentCitiesDropdown.addEventListener('change', async e => {
  const city = e.target.value;
  if (!city) return;
  try {
    const data = await fetchWeather(city);
    displayWeather(data);
    const forecast = await fetchForecast(city);
    displayForecast(forecast);
  } catch (err) {
    showError(err.message);
  }
});

updateRecentCities();

