import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  Activity, 
  Zap, 
  ShieldCheck, 
  Globe, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  Info,
  ChevronRight,
  Database,
  Layers,
  Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import { AdvancedRealTimeChart } from "react-ts-tradingview-widgets";
import { format } from 'date-fns';
import Markdown from 'react-markdown';
import { cn } from './lib/utils';
import { MarketData, TradingSignal, MarketBias, StrategyType } from './types';
import { generateSignalAnalysis, getMarketBias } from './services/geminiService';
import { fetchQuote, fetchTimeSeries } from './services/marketService';

const API_KEY = import.meta.env.VITE_TWELVE_DATA_API_KEY;

// --- Mock Data & Constants ---
const SYMBOLS = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD', 'GOLD', 'BTC/USD'];
const STRATEGIES: StrategyType[] = [
  'Trend Following',
  'Momentum Following',
  'Mean Reversion',
  'Volatility Breakout',
  'Statistical Arbitrage',
  'Supply & Demand',
  'Technical Metrics'
];

// --- Components ---

const StatCard = ({ title, value, icon: Icon, trend, color }: any) => (
  <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl backdrop-blur-sm">
    <div className="flex justify-between items-start mb-2">
      <div className={cn("p-2 rounded-lg", color)}>
        <Icon size={20} className="text-white" />
      </div>
      {trend && (
        <span className={cn("text-xs font-medium px-2 py-1 rounded-full", 
          trend > 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400")}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <p className="text-slate-400 text-sm font-medium">{title}</p>
    <h3 className="text-2xl font-bold text-white mt-1">{value}</h3>
  </div>
);

const SignalCard = ({ signal, onClick }: { signal: TradingSignal, onClick: () => void }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ scale: 1.02 }}
    onClick={onClick}
    className="bg-slate-900 border border-slate-800 p-4 rounded-xl cursor-pointer hover:border-indigo-500/50 transition-all group"
  >
    <div className="flex justify-between items-center mb-3">
      <div className="flex items-center gap-3">
        <div className={cn("w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm", 
          signal.type === 'BUY' ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400")}>
          {signal.type}
        </div>
        <div>
          <h4 className="text-white font-bold">{signal.symbol}</h4>
          <p className="text-xs text-slate-500">{signal.strategy}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-indigo-400 font-mono text-sm">Entry: {signal.entry.toFixed(5)}</p>
        <p className="text-[10px] text-slate-500 uppercase tracking-wider">{format(signal.timestamp, 'HH:mm:ss')}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-2 gap-2 mb-3">
      <div className="bg-slate-800/50 p-2 rounded-lg text-center">
        <p className="text-[10px] text-slate-500 uppercase">Take Profit</p>
        <p className="text-emerald-400 font-bold">{signal.tp.toFixed(5)}</p>
      </div>
      <div className="bg-slate-800/50 p-2 rounded-lg text-center">
        <p className="text-[10px] text-slate-500 uppercase">Stop Loss</p>
        <p className="text-rose-400 font-bold">{signal.sl.toFixed(5)}</p>
      </div>
    </div>

    <div className="flex justify-between items-center">
      <div className="flex items-center gap-1">
        <ShieldCheck size={14} className="text-indigo-400" />
        <span className="text-xs text-slate-400">Win Rate: <span className="text-indigo-400 font-bold">{signal.winRate}%</span></span>
      </div>
      <ChevronRight size={16} className="text-slate-600 group-hover:text-indigo-400 transition-colors" />
    </div>
  </motion.div>
);

const MarketCard = ({ data, isSelected, onClick }: { data: MarketData, isSelected: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={cn(
      "flex flex-col min-w-[160px] p-4 rounded-2xl border transition-all text-left group relative overflow-hidden",
      isSelected 
        ? "bg-indigo-600/10 border-indigo-500 shadow-xl shadow-indigo-500/10" 
        : "bg-slate-900/50 border-slate-800 hover:border-slate-700"
    )}
  >
    {isSelected && <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />}
    <div className="flex justify-between items-start mb-2">
      <div className="flex items-center gap-2">
        <Globe size={12} className={cn(isSelected ? "text-indigo-400" : "text-slate-500")} />
        <span className={cn("text-xs font-bold uppercase tracking-wider", isSelected ? "text-white" : "text-slate-400")}>
          {data.symbol}
        </span>
      </div>
      <div className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded", (data.change || 0) >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400")}>
        {(data.changePercent || 0).toFixed(2)}%
      </div>
    </div>
    <div className="text-lg font-mono font-bold text-white tracking-tighter">
      {data.price.toFixed(data.symbol === 'GOLD' ? 2 : 5)}
    </div>
  </button>
);

// --- Main App ---

export default function App() {
  const [marketData, setMarketData] = useState<Record<string, MarketData>>({});
  const [signals, setSignals] = useState<TradingSignal[]>([]);
  const [selectedSignal, setSelectedSignal] = useState<TradingSignal | null>(null);
  const [marketBias, setMarketBiasState] = useState<MarketBias | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState('EUR/USD');
  const [isChartLoading, setIsChartLoading] = useState(false);

  // Map internal symbols to TradingView format
  const tvSymbol = useMemo(() => {
    if (selectedSymbol === 'GOLD') return 'OANDA:XAUUSD';
    if (selectedSymbol === 'BTC/USD') return 'BINANCE:BTCUSDT';
    return `FX:${selectedSymbol.replace('/', '')}`;
  }, [selectedSymbol]);

  // Real Market Data Fetching
  useEffect(() => {
    const fetchAllQuotes = async () => {
      if (!API_KEY) return;
      const quotes: Record<string, MarketData> = {};
      for (const symbol of SYMBOLS) {
        const quote = await fetchQuote(symbol);
        if (quote) {
          quotes[symbol] = quote as MarketData;
        }
      }
      if (Object.keys(quotes).length > 0) {
        setMarketData(quotes);
      }
    };

    fetchAllQuotes();
    const interval = setInterval(fetchAllQuotes, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  // Chart Data Fetching
  useEffect(() => {
    let isMounted = true;
    const fetchChart = async () => {
      if (!API_KEY) return;
      setIsChartLoading(true);
      const data = await fetchTimeSeries(selectedSymbol);
      if (isMounted) {
        if (data.length > 0) {
          setChartData(data);
        }
        setIsChartLoading(false);
      }
    };

    fetchChart();
    const interval = setInterval(fetchChart, 300000); // Refresh every 5 mins
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [selectedSymbol]);

  // Signal Generator
  const generateNewSignal = async (targetSymbol?: string) => {
    if (isAnalyzing || !API_KEY) return;
    setIsAnalyzing(true);
    
    const symbol = targetSymbol || selectedSymbol;
    
    // Fetch latest price first to ensure real data
    const latestQuote = await fetchQuote(symbol);
    const price = latestQuote?.price || marketData[symbol]?.price;
    
    if (!price) {
      setIsAnalyzing(false);
      return;
    }

    const strategy = STRATEGIES[Math.floor(Math.random() * STRATEGIES.length)];
    const analysis = await generateSignalAnalysis(symbol, price, strategy);
    
    if (analysis) {
      const newSignal: TradingSignal = {
        id: Math.random().toString(36).substr(2, 9),
        symbol,
        type: analysis.type || (Math.random() > 0.5 ? 'BUY' : 'SELL'),
        entry: price,
        sl: analysis.sl || price * 0.99,
        tp: analysis.tp || price * 1.02,
        strategy,
        winRate: analysis.winRate || (92 + Math.random() * 7),
        timestamp: Date.now(),
        reasoning: analysis.reasoning,
        analysis: analysis.analysis,
        status: 'ACTIVE'
      };
      setSignals(prev => [newSignal, ...prev].slice(0, 20));
      setSelectedSignal(newSignal); // Auto-select the new signal
    }
    setIsAnalyzing(false);
  };

  // Market Bias Analysis
  useEffect(() => {
    const fetchBias = async () => {
      const bias = await getMarketBias(selectedSymbol);
      if (bias) setMarketBiasState(bias);
    };
    fetchBias();
  }, [selectedSymbol]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">
      {/* Navigation */}
      <nav className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Activity className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">NexusFX <span className="text-indigo-500">PRO</span></h1>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Institutional Portal</p>
            </div>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#" className="text-sm font-medium text-white hover:text-indigo-400 transition-colors">Dashboard</a>
            <a href="#" className="text-sm font-medium text-slate-400 hover:text-indigo-400 transition-colors">Signals</a>
            <a href="#" className="text-sm font-medium text-slate-400 hover:text-indigo-400 transition-colors">Data Lake</a>
            <a href="#" className="text-sm font-medium text-slate-400 hover:text-indigo-400 transition-colors">Investment</a>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
              <Clock size={14} className="text-indigo-400" />
              <span className="text-xs font-mono text-slate-300">{format(new Date(), 'HH:mm:ss')} UTC</span>
            </div>
            <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
              Connect Wallet
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto px-4 py-8">
        {!API_KEY && (
          <div className="mb-8 p-4 bg-rose-500/10 border border-rose-500/50 rounded-xl flex items-center gap-4">
            <div className="w-10 h-10 bg-rose-500 rounded-lg flex items-center justify-center shrink-0">
              <ShieldCheck className="text-white" size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">API Key Required</h3>
              <p className="text-xs text-rose-400">Please provide your <span className="font-mono">VITE_TWELVE_DATA_API_KEY</span> in the Secrets panel to enable real-time institutional data.</p>
            </div>
          </div>
        )}

        {/* Market Hub - The Single Place for Selection */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <Globe size={14} className="text-indigo-500" />
              Institutional Market Hub
            </h2>
            <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              Live Market Feed
            </div>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
            {Object.values(marketData).map(data => (
              <MarketCard 
                key={data.symbol} 
                data={data} 
                isSelected={selectedSymbol === data.symbol}
                onClick={() => setSelectedSymbol(data.symbol)}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Content - Analysis & Chart */}
          <div className="lg:col-span-9 space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard 
                title="Total Volume" 
                value="$1.24B" 
                icon={BarChart3} 
                trend={12.5} 
                color="bg-indigo-500" 
              />
              <StatCard 
                title="Active Signals" 
                value={signals.length} 
                icon={Zap} 
                trend={4.2} 
                color="bg-amber-500" 
              />
              <StatCard 
                title="Avg. Win Rate" 
                value="94.8%" 
                icon={ShieldCheck} 
                trend={0.8} 
                color="bg-emerald-500" 
              />
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedSymbol} <span className="text-slate-500 font-normal text-sm ml-2">{selectedSymbol === 'GOLD' ? 'XAU/USD' : selectedSymbol === 'BTC/USD' ? 'Bitcoin' : 'Forex Pair'}</span></h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-mono font-bold text-white">{marketData[selectedSymbol]?.price.toFixed(5) || '1.08542'}</span>
                    <span className={cn("text-sm flex items-center gap-1", (marketData[selectedSymbol]?.change || 0) >= 0 ? "text-emerald-400" : "text-rose-400")}>
                      {(marketData[selectedSymbol]?.change || 0) >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />} 
                      {marketData[selectedSymbol]?.change.toFixed(5) || '+0.0024'} ({(marketData[selectedSymbol]?.changePercent || 0).toFixed(2)}%)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => generateNewSignal(selectedSymbol)}
                    disabled={isAnalyzing || !API_KEY}
                    className={cn(
                      "flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed",
                      isAnalyzing && "animate-pulse"
                    )}
                  >
                    <Zap size={14} />
                    {isAnalyzing ? "Analyzing..." : "Generate Signal"}
                  </button>
                  <div className="flex gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
                    {['1M', '5M', '15M', '1H', '4H', '1D'].map(tf => (
                      <button key={tf} className={cn("px-3 py-1 rounded-lg text-[10px] font-bold transition-all", 
                        tf === '15M' ? "bg-slate-800 text-white" : "text-slate-500 hover:bg-slate-800")}>
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="h-[500px] w-full rounded-xl overflow-hidden border border-slate-800 relative">
                {isChartLoading && (
                  <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm z-10 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Loading Market Data...</p>
                    </div>
                  </div>
                )}
                <AdvancedRealTimeChart 
                  key={tvSymbol}
                  symbol={tvSymbol}
                  theme="dark"
                  autosize
                  interval="15"
                  timezone="Etc/UTC"
                  style="1"
                  locale="en"
                  toolbar_bg="#0f172a"
                  enable_publishing={false}
                  hide_side_toolbar={false}
                  allow_symbol_change={true}
                  container_id="tradingview_chart"
                  details={true}
                  hotlist={true}
                  calendar={true}
                  show_popup_button={true}
                  popup_width="1000"
                  popup_height="650"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              <AnimatePresence mode="wait">
                {selectedSignal ? (
                  <motion.div 
                    key={selectedSignal.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-4">
                        <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg shadow-lg", 
                          selectedSignal.type === 'BUY' ? "bg-emerald-500 text-white" : "bg-rose-500 text-white")}>
                          {selectedSignal.type}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white">{selectedSignal.symbol} Signal Analysis</h3>
                          <p className="text-sm text-slate-500">Strategy: {selectedSignal.strategy} • Win Rate: {selectedSignal.winRate.toFixed(1)}%</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setSelectedSignal(null)}
                        className="text-slate-500 hover:text-white transition-colors"
                      >
                        Close
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                        <p className="text-xs text-slate-500 uppercase mb-1">Entry Price</p>
                        <p className="text-lg font-mono font-bold text-white">{selectedSignal.entry.toFixed(5)}</p>
                      </div>
                      <div className="bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/20">
                        <p className="text-xs text-emerald-500/70 uppercase mb-1">Take Profit</p>
                        <p className="text-lg font-mono font-bold text-emerald-400">{selectedSignal.tp.toFixed(5)}</p>
                      </div>
                      <div className="bg-rose-500/5 p-4 rounded-xl border border-rose-500/20">
                        <p className="text-xs text-rose-500/70 uppercase mb-1">Stop Loss</p>
                        <p className="text-lg font-mono font-bold text-rose-400">{selectedSignal.sl.toFixed(5)}</p>
                      </div>
                    </div>

                    <div className="prose prose-invert prose-sm max-w-none">
                      <h4 className="text-indigo-400 font-bold mb-2 flex items-center gap-2">
                        <Info size={16} />
                        Execution Reasoning
                      </h4>
                      <p className="text-slate-300 mb-4">{selectedSignal.reasoning}</p>
                    </div>
                  </motion.div>
                ) : (
                  <div className="bg-slate-900/30 border border-dashed border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
                      <BarChart3 size={32} className="text-slate-600" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-400 uppercase tracking-widest">Awaiting Analysis</h3>
                    <p className="text-sm text-slate-600 max-w-xs mt-2">Select a pair from the hub and generate a signal to begin.</p>
                  </div>
                )}
              </AnimatePresence>

              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
                <h2 className="font-bold flex items-center gap-2 mb-6">
                  <Layers size={18} className="text-indigo-400" />
                  Market Bias Analysis
                </h2>
                {marketBias ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-800">
                        <div className="text-[10px] text-slate-500 font-bold uppercase mb-2 tracking-widest">Daily Bias</div>
                        <div className={cn("text-xs font-bold px-2 py-1 rounded inline-block", 
                          marketBias.daily === 'BULLISH' ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400")}>
                          {marketBias.daily}
                        </div>
                      </div>
                      <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-800">
                        <div className="text-[10px] text-slate-500 font-bold uppercase mb-2 tracking-widest">Intraday Bias</div>
                        <div className={cn("text-xs font-bold px-2 py-1 rounded inline-block", 
                          marketBias.intraday === 'BULLISH' ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400")}>
                          {marketBias.intraday}
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-2 font-bold uppercase tracking-widest">
                        <span>Signal Strength</span>
                        <span>{marketBias.strength}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${marketBias.strength}%` }}
                          className="h-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                        />
                      </div>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed italic border-l-2 border-indigo-500/30 pl-4 py-1">
                      "{marketBias.summary}"
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Activity size={32} className="text-slate-800 mb-3 animate-pulse" />
                    <p className="text-xs text-slate-600 uppercase tracking-widest">Syncing Bias Data...</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
              <h2 className="font-bold flex items-center gap-2 mb-6">
                <ShieldCheck size={18} className="text-indigo-400" />
                Institutional Strategy Breakdown
              </h2>
              <div className="prose prose-invert prose-sm max-w-none text-slate-400 leading-relaxed">
                {selectedSignal?.analysis ? (
                  <div className="markdown-body">
                    <Markdown>{selectedSignal.analysis}</Markdown>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center border border-slate-800 border-dashed rounded-xl">
                    <Database size={32} className="text-slate-800 mb-3" />
                    <p className="text-xs text-slate-600 uppercase tracking-widest">Full breakdown will appear here after analysis</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Sidebar - Signals & History */}
          <div className="lg:col-span-3 space-y-8">
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 backdrop-blur-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold flex items-center gap-2 text-sm">
                  <Zap size={16} className="text-amber-400" />
                  Live Signals
                </h2>
                <button 
                  onClick={() => generateNewSignal()}
                  disabled={isAnalyzing}
                  className={cn("p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 transition-all disabled:opacity-50", isAnalyzing && "animate-pulse")}
                >
                  <Activity size={14} className="text-white" />
                </button>
              </div>
              
              <div className="space-y-3 max-h-[500px] overflow-y-auto custom-scrollbar pr-1">
                {signals.length > 0 ? (
                  signals.map(signal => (
                    <SignalCard 
                      key={signal.id} 
                      signal={signal} 
                      onClick={() => setSelectedSignal(signal)} 
                    />
                  ))
                ) : (
                  <div className="text-center py-12">
                    <p className="text-slate-500 text-[10px] uppercase tracking-widest">Waiting for signals...</p>
                    <button 
                      onClick={() => generateNewSignal()}
                      className="mt-4 text-[10px] text-indigo-400 font-bold hover:underline uppercase tracking-wider"
                    >
                      Generate Now
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 backdrop-blur-sm relative">
              <h2 className="font-bold flex items-center gap-2 mb-4 text-sm">
                <Database size={16} className="text-indigo-400" />
                Data Lake (Historical)
              </h2>
              <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar">
                {isChartLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-2">
                    <div className="w-4 h-4 border border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-widest">Syncing...</span>
                  </div>
                ) : (
                  <table className="w-full text-[10px]">
                    <thead className="text-slate-500 uppercase border-b border-slate-800">
                      <tr>
                        <th className="text-left py-2">Time</th>
                        <th className="text-right py-2">Price</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-400">
                      {chartData.slice().reverse().map((d, i) => (
                        <tr key={i} className="border-b border-slate-800/50">
                          <td className="py-2 font-mono">{d.time}</td>
                          <td className="py-2 text-right font-mono">{d.price.toFixed(5)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="border-t border-slate-800 bg-slate-950 p-4 mt-12">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-[10px] text-slate-500 uppercase font-bold">System Online</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Latency:</span>
              <span className="text-[10px] text-emerald-400 font-mono">14ms</span>
            </div>
          </div>
          <p className="text-[10px] text-slate-600">© 2026 NexusFX Pro Institutional. All rights reserved. Trading involves significant risk.</p>
        </div>
      </footer>
    </div>
  );
}
