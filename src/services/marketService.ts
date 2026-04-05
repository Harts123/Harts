import { MarketData } from "../types";

const API_KEY = import.meta.env.VITE_TWELVE_DATA_API_KEY;
const BASE_URL = "https://api.twelvedata.com";

export async function fetchRealTimePrice(symbol: string): Promise<Partial<MarketData> | null> {
  if (!API_KEY) return null;
  try {
    const response = await fetch(`${BASE_URL}/price?symbol=${symbol}&apikey=${API_KEY}`);
    const data = await response.json();
    if (data.price) {
      return {
        price: parseFloat(data.price),
        timestamp: Date.now()
      };
    }
    return null;
  } catch (error) {
    console.error(`Error fetching price for ${symbol}:`, error);
    return null;
  }
}

export async function fetchQuote(symbol: string): Promise<Partial<MarketData> | null> {
  if (!API_KEY) return null;
  try {
    const response = await fetch(`${BASE_URL}/quote?symbol=${symbol}&apikey=${API_KEY}`);
    const data = await response.json();
    if (data.symbol) {
      return {
        symbol: data.symbol,
        price: parseFloat(data.price),
        change: parseFloat(data.change),
        changePercent: parseFloat(data.percent_change),
        high: parseFloat(data.high),
        low: parseFloat(data.low),
        volume: parseFloat(data.volume || "0"),
        timestamp: Date.now()
      };
    }
    return null;
  } catch (error) {
    console.error(`Error fetching quote for ${symbol}:`, error);
    return null;
  }
}

export async function fetchTimeSeries(symbol: string, interval: string = "15min"): Promise<any[]> {
  if (!API_KEY) return [];
  try {
    const response = await fetch(`${BASE_URL}/time_series?symbol=${symbol}&interval=${interval}&outputsize=50&apikey=${API_KEY}`);
    const data = await response.json();
    if (data.values) {
      return data.values.map((v: any) => ({
        time: v.datetime.split(' ')[1] || v.datetime,
        price: parseFloat(v.close),
        high: parseFloat(v.high),
        low: parseFloat(v.low),
        open: parseFloat(v.open)
      })).reverse();
    }
    return [];
  } catch (error) {
    console.error(`Error fetching time series for ${symbol}:`, error);
    return [];
  }
}
