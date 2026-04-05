export interface MarketData {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  volume: number;
  timestamp: number;
}

export interface TradingSignal {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  entry: number;
  sl: number;
  tp: number;
  strategy: string;
  winRate: number;
  timestamp: number;
  reasoning: string;
  analysis: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

export interface MarketBias {
  daily: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  intraday: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  strength: number;
  summary: string;
}

export type StrategyType = 
  | 'Trend Following'
  | 'Momentum Following'
  | 'Mean Reversion'
  | 'Volatility Breakout'
  | 'Statistical Arbitrage'
  | 'Supply & Demand'
  | 'Technical Metrics';
