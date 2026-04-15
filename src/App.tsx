/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Thermometer, 
  Droplets, 
  Wind, 
  Info, 
  AlertTriangle, 
  CheckCircle2, 
  Snowflake,
  RefreshCcw,
  MapPin,
  Loader2
} from 'lucide-react';

// --- Types & Constants ---

interface CoolingLevel {
  index: number;
  label: string;
  description: string;
  color: string;
  bgColor: string;
  icon: React.ReactNode;
}

const LEVELS: CoolingLevel[] = [
  {
    index: 0,
    label: '不要',
    description: '冷房は必要ありません。窓を開けて換気するだけで十分快適です。',
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-50',
    icon: <CheckCircle2 className="w-6 h-6" />
  },
  {
    index: 20,
    label: 'ほぼ不要',
    description: '基本的には不要ですが、風通しが悪い場合は扇風機などを併用しましょう。',
    color: 'text-teal-500',
    bgColor: 'bg-teal-50',
    icon: <Wind className="w-6 h-6" />
  },
  {
    index: 40,
    label: '弱めに使用',
    description: '少し蒸し暑さを感じるかもしれません。弱めの設定で冷房を入れると快適です。',
    color: 'text-sky-500',
    bgColor: 'bg-sky-50',
    icon: <Snowflake className="w-6 h-6 opacity-50" />
  },
  {
    index: 60,
    label: '使用推奨',
    description: '蒸し暑いです。冷房を適切に使用して、熱中症に注意してください。',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
    icon: <Snowflake className="w-6 h-6" />
  },
  {
    index: 80,
    label: '必須',
    description: 'かなり暑いです。冷房をしっかり使い、水分補給も忘れずに行いましょう。',
    color: 'text-indigo-500',
    bgColor: 'bg-indigo-50',
    icon: <AlertTriangle className="w-6 h-6" />
  },
  {
    index: 100,
    label: '厳重警戒',
    description: '危険な暑さです。冷房をフル活用し、外出は極力控えましょう。',
    color: 'text-rose-500',
    bgColor: 'bg-rose-50',
    icon: <AlertTriangle className="w-6 h-6" />
  }
];

// --- Components ---

export default function App() {
  const [temp, setTemp] = useState<number>(28);
  const [humidity, setHumidity] = useState<number>(60);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const fetchWeather = () => {
    if (!navigator.geolocation) {
      setWeatherError('お使いのブラウザは位置情報に対応していません。');
      return;
    }

    setIsLoadingWeather(true);
    setWeatherError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m`
          );
          const data = await response.json();
          
          if (data.current) {
            setTemp(data.current.temperature_2m);
            setHumidity(data.current.relative_humidity_2m);
          } else {
            throw new Error('気象データの取得に失敗しました。');
          }
        } catch (error) {
          setWeatherError('データの取得中にエラーが発生しました。');
          console.error(error);
        } finally {
          setIsLoadingWeather(false);
        }
      },
      (error) => {
        setIsLoadingWeather(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setWeatherError('位置情報の利用が許可されませんでした。');
            break;
          case error.POSITION_UNAVAILABLE:
            setWeatherError('位置情報が利用できません。');
            break;
          case error.TIMEOUT:
            setWeatherError('タイムアウトしました。');
            break;
          default:
            setWeatherError('未知のエラーが発生しました。');
            break;
        }
      }
    );
  };

  // 不快指数 (Discomfort Index) の計算
  // DI = 0.81 * T + 0.01 * H * (0.99 * T - 14.3) + 46.3
  const discomfortIndex = useMemo(() => {
    return 0.81 * temp + 0.01 * humidity * (0.99 * temp - 14.3) + 46.3;
  }, [temp, humidity]);

  // 冷房指数 (0-100) へのマッピング
  const coolingIndex = useMemo(() => {
    if (discomfortIndex < 65) return 0;
    if (discomfortIndex < 70) return 20;
    if (discomfortIndex < 75) return 40;
    if (discomfortIndex < 80) return 60;
    if (discomfortIndex < 85) return 80;
    return 100;
  }, [discomfortIndex]);

  const currentLevel = useMemo(() => {
    return LEVELS.find(l => l.index === coolingIndex) || LEVELS[0];
  }, [coolingIndex]);

  const reset = () => {
    setTemp(28);
    setHumidity(60);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans p-4 md:p-8 flex flex-col items-center">
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl mb-8 text-center"
      >
        <h1 className="text-3xl font-bold tracking-tight text-slate-800 mb-2">
          冷房指数 <span className="text-blue-600">Calculator</span>
        </h1>
        <p className="text-slate-500 text-sm">
          現在の気温と湿度から、最適な冷房設定の目安を計算します。
        </p>
      </motion.header>

      <main className="w-full max-w-2xl space-y-6">
        {/* Data Cards Row */}
        <div className="grid grid-cols-2 gap-4">
          {/* Temperature Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center gap-4"
          >
            <div className="flex items-center gap-2 text-rose-500 font-bold text-xs uppercase tracking-wider">
              <Thermometer className="w-4 h-4" />
              Temperature
            </div>
            <div className="flex flex-col items-center">
              <span className="text-4xl font-black text-slate-800 leading-none">
                {temp.toFixed(1)}
              </span>
              <span className="text-sm font-bold text-slate-400 mt-1">°C</span>
            </div>
          </motion.div>

          {/* Humidity Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center gap-4"
          >
            <div className="flex items-center gap-2 text-blue-500 font-bold text-xs uppercase tracking-wider">
              <Droplets className="w-4 h-4" />
              Humidity
            </div>
            <div className="flex flex-col items-center">
              <span className="text-4xl font-black text-slate-800 leading-none">
                {humidity}
              </span>
              <span className="text-sm font-bold text-slate-400 mt-1">%</span>
            </div>
          </motion.div>
        </div>

        {/* Result Section */}
        <motion.section 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center relative overflow-hidden"
        >
          {/* Background Decoration */}
          <div className={`absolute top-0 right-0 w-48 h-48 ${currentLevel.bgColor} rounded-full -mr-24 -mt-24 blur-3xl opacity-50 transition-colors duration-500`} />
          
          <div className="relative z-10 flex flex-col items-center w-full">
            <div className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-8">
              Cooling Necessity Index
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center w-full">
              {/* Gauge Visualization */}
              <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
                <svg className="w-full h-full -rotate-90">
                  <circle
                    cx="96"
                    cy="96"
                    r="80"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="16"
                    className="text-slate-100"
                  />
                  <motion.circle
                    cx="96"
                    cy="96"
                    r="80"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="16"
                    strokeDasharray="502.65"
                    initial={{ strokeDashoffset: 502.65 }}
                    animate={{ strokeDashoffset: 502.65 - (502.65 * coolingIndex) / 100 }}
                    transition={{ type: 'spring', stiffness: 50, damping: 15 }}
                    className={`${currentLevel.color} transition-colors duration-500`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <motion.span 
                    key={coolingIndex}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-5xl font-black text-slate-800"
                  >
                    {coolingIndex}
                  </motion.span>
                  <span className="text-xs font-bold text-slate-400">LEVEL</span>
                </div>
              </div>

              {/* Text Result */}
              <AnimatePresence mode="wait">
                <motion.div 
                  key={currentLevel.index}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="text-left space-y-4"
                >
                  <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-2xl ${currentLevel.bgColor} ${currentLevel.color} font-black text-xl shadow-sm`}>
                    {currentLevel.icon}
                    {currentLevel.label}
                  </div>
                  <p className="text-slate-500 text-base leading-relaxed font-medium">
                    {currentLevel.description}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.section>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button 
            onClick={fetchWeather}
            disabled={isLoadingWeather}
            className="flex items-center justify-center gap-3 py-4 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-2xl transition-all text-sm font-black shadow-lg shadow-blue-100 active:scale-[0.98]"
          >
            {isLoadingWeather ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <MapPin className="w-5 h-5" />
            )}
            現在地の天気を取得
          </button>
          
          <button 
            onClick={reset}
            className="flex items-center justify-center gap-3 py-4 px-6 bg-white border border-slate-100 hover:bg-slate-50 text-slate-500 rounded-2xl transition-all text-sm font-bold active:scale-[0.98]"
          >
            <RefreshCcw className="w-5 h-5" />
            リセット
          </button>
        </div>

        {weatherError && (
          <motion.p 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="text-xs text-rose-500 text-center font-bold bg-rose-50 py-2 rounded-xl border border-rose-100"
          >
            {weatherError}
          </motion.p>
        )}
      </main>

      {/* Info Section */}
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="w-full max-w-2xl mt-8 p-6 bg-slate-800 text-slate-300 rounded-3xl shadow-lg"
      >
        <div className="flex items-start gap-4">
          <div className="p-2 bg-slate-700 rounded-lg">
            <Info className="w-5 h-5 text-blue-400" />
          </div>
          <div className="space-y-2">
            <h3 className="font-bold text-white">冷房指数とは？</h3>
            <p className="text-sm leading-relaxed opacity-80">
              不快指数（DI）を元に、日本国内の一般的な気象条件に合わせて計算された指標です。
              湿度が上がると、同じ気温でも体感温度が高くなり、冷房の必要性が増します。
              このアプリでは、不快指数が75を超えると「冷房推奨」、80を超えると「必須」としています。
              <br />
              <span className="text-[10px] opacity-60">※気象データは Open-Meteo API を使用しています。</span>
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-[11px] font-mono opacity-60">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500" /> 快適 (DI &lt; 70)
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-sky-500" /> やや不快 (70-75)
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-blue-500" /> 不快 (75-80)
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-rose-500" /> 酷暑 (DI &gt; 80)
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <footer className="mt-12 text-slate-400 text-xs text-center">
        <p>© 2026 冷房指数計算機 - 快適な夏を過ごしましょう</p>
      </footer>
    </div>
  );
}
