// TODO: wire up to a real weather API. For now this just renders
// placeholder data so the layout/markup is ready to receive it.
async function loadWeather() {
  const weather = document.getElementById('weather');

  // Stand-in for the future API response shape.
  const data = {
    tempF: 68,
    condition: 'Partly cloudy',
    location: 'Seattle, WA',
  };

  weather.innerHTML = `
    <h2>Weather</h2>
    <div class="temp">${data.tempF}&deg;F</div>
    <div class="condition">${data.condition}</div>
    <div class="location">${data.location}</div>
  `;
}

loadWeather();
