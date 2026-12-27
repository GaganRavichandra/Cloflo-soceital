/**
 * Open-Meteo & IMD Doppler Radar weather client
 */

export async function fetchLiveWeather(lat = 12.9260, lon = 77.6848) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&forecast_days=2&timezone=Asia%2FKolkata`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const data = await res.json();
      return {
        temperature: data.current?.temperature_2m != null ? Math.round(data.current.temperature_2m) : null,
        humidity: data.current?.relative_humidity_2m != null ? Math.round(data.current.relative_humidity_2m) : null,
        precipitationRate:
          data.current?.precipitation != null
            ? Number(data.current.precipitation)
            : data.current?.rain != null
              ? Number(data.current.rain)
              : null,
        windSpeed: data.current?.wind_speed_10m != null ? Number(data.current.wind_speed_10m) : null,
        weatherCode: data.current?.weather_code ?? null,
        hourlyPrecipitation: data.hourly?.precipitation?.slice(0, 24) || [],
        hourlyProbabilities: data.hourly?.precipitation_probability?.slice(0, 24) || [],
        status: 'LIVE'
      };
    }
  } catch {
    // Do not return fabricated rainfall as live weather
  }

  return {
    temperature: null,
    humidity: null,
    precipitationRate: null,
    windSpeed: null,
    weatherCode: null,
    hourlyPrecipitation: [],
    hourlyProbabilities: [],
    status: 'UNAVAILABLE'
  };
}
