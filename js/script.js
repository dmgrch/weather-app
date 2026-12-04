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
const cityFormSubmit = document.querySelector(".city-form__submit");

const WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast";

let currentCity = null;

async function getWeather(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        timezone: "auto",
        forecast_days: 3
    });

    const response = await fetch(`${WEATHER_API_URL}?${params}`);

    if (!response.ok) {
        throw new Error("Не удалось получить прогноз погоды");
    }

    return await response.json();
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

function renderCurrentWeather(city, data) {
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

    updated.textContent = new Date().toLocaleTimeString("ru-RU", {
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
        state === "loading" || state === "empty";
}

function renderWeather(city, data) {
    renderCurrentWeather(city, data);
    renderForecast(data);

    setWeatherState("success");
}

function showWeatherError(message) {
    weatherErrorMessage.textContent = message;

    setWeatherState("error");
}

function openCityModal() {
    cityModalOverlay.hidden = false;
    cityInput.focus();
}

function closeCityModal() {
    cityModalOverlay.hidden = true;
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

async function loadWeather(city) {
    setWeatherState("loading");

    try {
        const data = await getWeather(
            city.latitude,
            city.longitude
        );

        renderWeather(city, data);
    } catch (error) {
        console.error(error);

        showWeatherError(
            "Проверьте подключение к интернету и попробуйте обновить данные."
        );
    }
}

refreshButton.addEventListener("click", () => {
    if (currentCity) {
        loadWeather(currentCity);
    }
});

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

cityFormSubmit.disabled = true;

requestGeolocation();