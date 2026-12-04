const weatherEmpty = document.querySelector(".weather__empty");
const weatherContent = document.querySelector(".weather__content");
const weatherLoading = document.querySelector(".weather__loading");
const weatherError = document.querySelector(".weather__error");
const weatherErrorMessage = document.querySelector(".weather__error-message");

const refreshButton = document.querySelector(".refresh-button");

const currentWeatherCity = document.querySelector(".current-weather__city");
const currentWeatherIcon = document.querySelector(".current-weather__icon");
const currentWeatherTemperature = document.querySelector(".current-weather__temperature");
const currentWeatherDescription = document.querySelector(".current-weather__description");
const currentWeatherMax = document.querySelector(".current-weather__max");
const currentWeatherMin = document.querySelector(".current-weather__min");

const feelsLike = document.querySelector(".weather-details__feels-like");
const humidity = document.querySelector(".weather-details__humidity");
const wind = document.querySelector(".weather-details__wind");
const updated = document.querySelector(".weather-details__updated");

const forecastList = document.querySelector(".forecast__list");

const weatherEmptyMessage = document.querySelector(".weather__empty p");
const weatherLoadingMessage = document.querySelector(".weather__loading p");

const addCityButton = document.querySelector(".add-city-button");
const cityModalOverlay = document.querySelector(".city-modal-overlay");
const cityModalCloseButton = document.querySelector(".city-modal__close");

const cityInput = document.querySelector(".city-form__input");

const cityForm = document.querySelector(".city-form");
const citySuggestions = document.querySelector(".city-form__suggestions");
const cityFormError = document.querySelector(".city-form__error");

const cityList = document.querySelector(".city-list");

const WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODING_API_URL = "https://geocoding-api.open-meteo.com/v1/search";

const STORAGE_KEY = "weatherApp";

const SEARCH_DELAY = 400;

let currentCity = null;
let cities = [];
let selectedCity = null;
let searchTimer;
let searchVersion = 0;

const weatherByCity = new Map();

let isRefreshing = false;

async function getWeather(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        timezone: "auto",
        forecast_days: 3
    });

    const response = await fetch(
        `${WEATHER_API_URL}?${params}`,
        {
            cache: "no-store"
        }
    );

    if (!response.ok) {
        throw new Error("Не удалось получить прогноз погоды");
    }

    return await response.json();
}

async function searchCities(name) {
    const params = new URLSearchParams({
        name: name,
        count: 20,
        language: "ru",
        format: "json"
    });

    const response = await fetch(
        `${GEOCODING_API_URL}?${params}`
    );

    if (!response.ok) {
        throw new Error("Не удалось выполнить поиск городов");
    }

    const data = await response.json();

    const results = data.results || [];

    return results.filter((city) => {
        return city.feature_code?.startsWith("PPL");
    }).slice(0, 5);
}

function getWeatherInfo(code) {
    if (code === 0) {
        return { description: "Ясно", icon: "☀️" };
    }

    if (code === 1) {
        return { description: "Преимущественно ясно", icon: "🌤️" };
    }

    if (code === 2) {
        return { description: "Переменная облачность", icon: "⛅" };
    }

    if (code === 3) {
        return { description: "Пасмурно", icon: "☁️" };
    }

    if ([45, 48].includes(code)) {
        return { description: "Туман", icon: "🌫️" };
    }

    if ([51, 53, 55].includes(code)) {
        return { description: "Морось", icon: "🌦️" };
    }

    if ([56, 57, 66, 67].includes(code)) {
        return { description: "Ледяные осадки", icon: "🌧️" };
    }

    if ([61, 63, 65].includes(code)) {
        return { description: "Дождь", icon: "🌧️" };
    }

    if ([71, 73, 75, 77].includes(code)) {
        return { description: "Снег", icon: "🌨️" };
    }

    if ([80, 81, 82].includes(code)) {
        return { description: "Ливень", icon: "🌧️" };
    }

    if ([85, 86].includes(code)) {
        return { description: "Снегопад", icon: "🌨️" };
    }

    if ([95, 96, 99].includes(code)) {
        return { description: "Гроза", icon: "⛈️" };
    }

    return { description: "Нет данных", icon: "—" };
}

function formatTemperature(value) {
    if (!Number.isFinite(value)) {
        return "—";
    }

    return `${Math.round(value)}°`;
}

function renderCurrentWeather(city, data, loadedAt) {
    const current = data.current;
    const daily = data.daily;

    const weatherInfo = getWeatherInfo(current.weather_code);

    currentWeatherCity.textContent = city.name;
    currentWeatherIcon.textContent = weatherInfo.icon;

    currentWeatherTemperature.textContent =
        formatTemperature(current.temperature_2m);

    currentWeatherDescription.textContent =
        weatherInfo.description;

    currentWeatherMax.textContent =
        `Макс. ${formatTemperature(daily.temperature_2m_max[0])}`;

    currentWeatherMin.textContent =
        `Мин. ${formatTemperature(daily.temperature_2m_min[0])}`;

    feelsLike.textContent =
        formatTemperature(current.apparent_temperature);

    humidity.textContent = Number.isFinite(current.relative_humidity_2m)
        ? `${current.relative_humidity_2m}%`
        : "—";

    wind.textContent = Number.isFinite(current.wind_speed_10m)
        ? `${Math.round(current.wind_speed_10m)} км/ч`
        : "—";

    updated.textContent = loadedAt.toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: data.timezone
    });
}

function createForecastItem(day, code, minTemperature, maxTemperature) {
    const weatherInfo = getWeatherInfo(code);

    const item = document.createElement("li");
    item.className = "forecast-item";

    const info = document.createElement("div");
    info.className = "forecast-item__info";

    const dayName = document.createElement("span");
    dayName.className = "forecast-item__day";
    dayName.textContent = day;

    const description = document.createElement("span");
    description.className = "forecast-item__description";
    description.textContent = weatherInfo.description;

    const icon = document.createElement("span");
    icon.className = "forecast-item__icon";
    icon.textContent = weatherInfo.icon;

    const min = document.createElement("span");
    min.className = "forecast-item__min";
    min.textContent = formatTemperature(minTemperature);

    const max = document.createElement("span");
    max.className = "forecast-item__max";
    max.textContent = formatTemperature(maxTemperature);

    info.append(dayName, description);
    item.append(info, icon, min, max);

    return item;
}

function renderForecast(data) {
    const daily = data.daily;

    const days = [
        "Сегодня",
        "Завтра",
        "Послезавтра"
    ];

    forecastList.replaceChildren();

    for (let index = 0; index < days.length; index++) {
        const item = createForecastItem(
            days[index],
            daily.weather_code[index],
            daily.temperature_2m_min[index],
            daily.temperature_2m_max[index]
        );

        forecastList.append(item);
    }
}

function setWeatherState(state) {
    weatherEmpty.hidden = state !== "empty";
    weatherLoading.hidden = state !== "loading";
    weatherError.hidden = state !== "error";
    weatherContent.hidden = state !== "success";

    refreshButton.disabled =
        isRefreshing ||
        state === "loading" ||
        cities.length === 0;
}

function renderWeather(city, data, loadedAt) {
    renderCurrentWeather(city, data, loadedAt);
    renderForecast(data);

    setWeatherState("success");
}

function showWeatherError(message) {
    weatherErrorMessage.textContent = message;

    setWeatherState("error");
}

function showCityError(message) {
    cityFormError.textContent = message;
    cityFormError.hidden = false;
}

function hideCityError() {
    cityFormError.textContent = "";
    cityFormError.hidden = true;
}

function clearSuggestions() {
    citySuggestions.replaceChildren();
    citySuggestions.hidden = true;
}

function openCityModal() {
    resetCitySearch();

    cityModalOverlay.hidden = false;
    cityInput.focus();
}

function closeCityModal() {
    resetCitySearch();

    cityModalOverlay.hidden = true;
}

function createCitySuggestion(city) {
    const item = document.createElement("li");
    item.className = "city-suggestion";

    const button = document.createElement("button");
    button.className = "city-suggestion__button";
    button.type = "button";

    const name = document.createElement("span");
    name.className = "city-suggestion__name";
    name.textContent = city.name;

    const region = document.createElement("span");
    region.className = "city-suggestion__region";

    region.textContent = [city.admin1, city.country]
        .filter(Boolean)
        .join(", ");

    button.append(name, region);
    item.append(button);

    button.addEventListener("click", () => {
        selectCitySuggestion(city);
    });

    return item;
}

function renderCitySuggestions(results) {
    clearSuggestions();

    if (results.length === 0) {
        showCityError(
            "Город не найден. Проверьте название."
        );

        return;
    }

    results.forEach((city) => {
        const item = createCitySuggestion(city);

        citySuggestions.append(item);
    });

    citySuggestions.hidden = false;
}

function selectCitySuggestion(city) {
    selectedCity = {
        id: city.id,
        name: city.name,
        country: city.country || "",
        region: city.admin1 || "",
        latitude: city.latitude,
        longitude: city.longitude
    };

    cityInput.value = selectedCity.name;

    clearSuggestions();
    hideCityError();
}

function handleCityInput() {
    const query = cityInput.value.trim();

    selectedCity = null;

    clearTimeout(searchTimer);
    clearSuggestions();
    hideCityError();

    const version = ++searchVersion;

    if (query.length < 2) {
        return;
    }

    searchTimer = setTimeout(async () => {
        try {
            const results = await searchCities(query);

            if (version !== searchVersion) {
                return;
            }

            renderCitySuggestions(results);
        } catch (error) {
            if (version !== searchVersion) {
                return;
            }

            console.error(error);

            showCityError(
                "Не удалось выполнить поиск. Попробуйте ещё раз."
            );
        }
    }, SEARCH_DELAY);
}

function resetCitySearch() {
    clearTimeout(searchTimer);
    searchVersion++;

    selectedCity = null;

    cityForm.reset();

    clearSuggestions();
    hideCityError();
}

function handleCitySubmit(event) {
    event.preventDefault();

    if (!cityInput.value.trim()) {
        showCityError("Введите название города.");
        return;
    }

    if (!selectedCity) {
        showCityError(
            "Выберите город из предложенного списка."
        );

        return;
    }

    const alreadyExists = cities.some((city) => {
        return city.id === selectedCity.id;
    });

    if (alreadyExists) {
        showCityError("Этот город уже добавлен.");
        return;
    }

    cities.push(selectedCity);

    currentCity = selectedCity;

    saveCities();

    closeCityModal();

    loadWeather(currentCity);
}

function handleGeolocationError() {
    currentCity = null;

    weatherLoadingMessage.textContent =
        "Загружаем прогноз погоды...";

    weatherEmptyMessage.textContent =
        "Не удалось определить местоположение. Добавьте город вручную.";

    addCityButton.disabled = false;

    setWeatherState("empty");

    openCityModal();
}

function saveCities() {
    const state = {
        cities: cities,
        currentCityId: currentCity?.id ?? null
    };

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
    );
}

function loadCities() {
    const savedState = localStorage.getItem(STORAGE_KEY);

    if (!savedState) {
        return false;
    }

    try {
        const state = JSON.parse(savedState);

        if (!Array.isArray(state.cities) || state.cities.length === 0) {
            return false;
        }

        cities = state.cities;

        currentCity = cities.find((city) => {
            return city.id === state.currentCityId;
        }) || cities[0];

        return true;
    } catch (error) {
        console.error(error);

        return false;
    }
}

function requestGeolocation() {
    if (!navigator.geolocation) {
        handleGeolocationError();
        return;
    }

    weatherLoadingMessage.textContent =
        "Определяем ваше местоположение...";

    setWeatherState("loading");

    addCityButton.disabled = true;

    navigator.geolocation.getCurrentPosition(
        (position) => {
            currentCity = {
                id: "current",
                name: "Текущее местоположение",
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            };

            cities.push(currentCity);

            saveCities();

            weatherLoadingMessage.textContent =
                "Загружаем прогноз погоды...";

            addCityButton.disabled = false;

            loadWeather(currentCity);
        },
        handleGeolocationError,
        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

function createCityCard(city, index) {
    const card = document.createElement("li");
    card.className = "city-card";

    const isActive = currentCity?.id === city.id;

    if (isActive) {
        card.classList.add("city-card--active");
    }

    const selectButton = document.createElement("button");
    selectButton.className = "city-card__select";
    selectButton.type = "button";
    selectButton.setAttribute("aria-pressed", isActive);

    const name = document.createElement("span");
    name.className = "city-card__name";
    name.textContent = city.name;

    const temperature = document.createElement("span");
    temperature.className = "city-card__temperature";
    temperature.textContent = "—";

    const description = document.createElement("span");
    description.className = "city-card__description";

    const weather = weatherByCity.get(city.id);

    if (weather?.status === "success") {
        const current = weather.data.current;

        temperature.textContent =
            formatTemperature(current.temperature_2m);

        description.textContent =
            getWeatherInfo(current.weather_code).description;
    } else if (weather?.status === "error") {
        description.textContent = "Ошибка загрузки";
    } else {
        description.textContent = "Загрузка...";
    }

    selectButton.append(name, temperature, description);
    card.append(selectButton);

    selectButton.addEventListener("click", () => {
        selectCity(city.id);
    });

    if (index !== 0) {
        const removeButton = document.createElement("button");

        removeButton.className = "city-card__remove";
        removeButton.type = "button";
        removeButton.textContent = "×";

        removeButton.setAttribute(
            "aria-label",
            `Удалить ${city.name}`
        );

        removeButton.addEventListener("click", () => {
            removeCity(city.id);
        });

        card.append(removeButton);
    }

    return card;
}

function renderCityList() {
    cityList.replaceChildren();

    cities.forEach((city, index) => {
        const card = createCityCard(city, index);

        cityList.append(card);
    });
}

function renderSelectedWeather() {
    if (!currentCity) {
        setWeatherState("empty");
        return;
    }

    const weather = weatherByCity.get(currentCity.id);

    if (!weather || weather.status === "loading") {
        setWeatherState("loading");
        return;
    }

    if (weather.status === "error") {
        showWeatherError(
            "Не удалось загрузить прогноз. Попробуйте обновить данные."
        );

        return;
    }

    renderWeather(
        currentCity,
        weather.data,
        weather.loadedAt
    );
}

function selectCity(id) {
    const city = cities.find((city) => {
        return city.id === id;
    });

    if (!city) {
        return;
    }

    currentCity = city;

    saveCities();

    renderCityList();
    renderSelectedWeather();
}

function removeCity(id) {
    const index = cities.findIndex((city) => {
        return city.id === id;
    });

    if (index <= 0) {
        return;
    }

    cities.splice(index, 1);

    weatherByCity.delete(id);

    if (currentCity?.id === id) {
        currentCity = cities[0];
    }

    saveCities();

    renderCityList();
    renderSelectedWeather();
}

async function refreshAllWeather() {
    if (isRefreshing || cities.length === 0) {
        return;
    }

    isRefreshing = true;

    refreshButton.disabled = true;

    try {
        await Promise.all(
            cities.map((city) => {
                return loadWeather(city);
            })
        );
    } finally {
        isRefreshing = false;

        renderSelectedWeather();
    }
}

async function loadWeather(city) {
    const weather = {
        status: "loading",
        data: null,
        loadedAt: null
    };

    weatherByCity.set(city.id, weather);

    renderCityList();

    if (currentCity?.id === city.id) {
        renderSelectedWeather();
    }

    try {
        const data = await getWeather(
            city.latitude,
            city.longitude
        );

        if (!data.current || !data.daily) {
            throw new Error("Некорректные данные о погоде");
        }

        weather.status = "success";
        weather.data = data;
        weather.loadedAt = new Date();
    } catch (error) {
        console.error(error);

        weather.status = "error";
    }

    if (weatherByCity.get(city.id) !== weather) {
        return;
    }

    renderCityList();

    if (currentCity?.id === city.id) {
        renderSelectedWeather();
    }
}

function initializeApp() {
    if (loadCities()) {
        renderCityList();
        refreshAllWeather();
    } else {
        requestGeolocation();
    }
}

refreshButton.addEventListener("click", refreshAllWeather);

addCityButton.addEventListener("click", openCityModal);

cityModalCloseButton.addEventListener("click", closeCityModal);

cityModalOverlay.addEventListener("click", (event) => {
    if (event.target === cityModalOverlay) {
        closeCityModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeCityModal();
    }
});

cityInput.addEventListener("input", handleCityInput);

cityForm.addEventListener("submit", handleCitySubmit);

cityForm.noValidate = true;

initializeApp();