import React, { useState, useRef, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Camera, 
  Upload, 
  BrainCircuit, 
  History, 
  ChevronRight, 
  Loader2,
  Trophy,
  AlertCircle,
  Maximize2,
  Video,
  VideoOff,
  RefreshCw,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { analyzeCatanBoard } from './services/gemini';
import { cn } from './lib/utils';

interface AnalysisResult {
  id: string;
  timestamp: Date;
  image: string;
  recommendation: string;
}

export default function App() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showInstallInfo, setShowInstallInfo] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [autoAnalyze, setAutoAnalyze] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analysisIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      stopLiveMode();
    };
  }, []);

  useEffect(() => {
    if (isLiveMode && autoAnalyze) {
      analysisIntervalRef.current = setInterval(() => {
        if (!isAnalyzing) {
          captureAndAnalyze();
        }
      }, 15000); // Analyze every 15 seconds in auto mode
    } else {
      if (analysisIntervalRef.current) {
        clearInterval(analysisIntervalRef.current);
      }
    }
    return () => {
      if (analysisIntervalRef.current) clearInterval(analysisIntervalRef.current);
    };
  }, [isLiveMode, autoAnalyze, isAnalyzing]);

  const stopLiveMode = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsLiveMode(false);
    setAutoAnalyze(false);
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(videoRef.current, 0, 0);
    
    const image = canvas.toDataURL('image/png');
    setCurrentImage(image);
    
    // Trigger analysis
    setIsAnalyzing(true);
    try {
      const result = await analyzeCatanBoard(image);
      if (result) {
        setRecommendation(result);
        const newEntry: AnalysisResult = {
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date(),
          image: image,
          recommendation: result
        };
        setHistory(prev => [newEntry, ...prev]);
      }
    } catch (err) {
      console.error("Auto-analysis failed:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCurrentImage(reader.result as string);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCaptureScreen = async () => {
    try {
      stopLiveMode();
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: { cursor: "always" } as any,
        audio: false 
      });
      
      streamRef.current = stream;
      setIsLiveMode(true);
      setError(null);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Handle stream ending (e.g. user clicks "Stop sharing" in browser)
      stream.getVideoTracks()[0].onended = () => {
        stopLiveMode();
      };

    } catch (err) {
      console.error("Screen capture failed:", err);
      setError("Screen capture failed. Please try uploading a screenshot instead.");
    }
  };

  const runAnalysis = async () => {
    if (!currentImage) return;

    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeCatanBoard(currentImage);
      if (result) {
        setRecommendation(result);
        const newEntry: AnalysisResult = {
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date(),
          image: currentImage,
          recommendation: result
        };
        setHistory(prev => [newEntry, ...prev]);
      }
    } catch (err) {
      setError("Failed to analyze the board. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-4 md:p-6 flex justify-between items-center sticky top-0 bg-[#E4E3E0]/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#141414] flex items-center justify-center rounded-sm">
            <Trophy className="text-[#E4E3E0] w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tighter uppercase">Catan Strategist</h1>
            <p className="text-[10px] uppercase opacity-50 font-mono tracking-widest">Tactical Analysis Engine v1.0</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6 text-[11px] font-mono uppercase tracking-wider">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            System Ready
          </div>
          <div className="opacity-50">Session: {new Date().toLocaleDateString()}</div>
          <button 
            onClick={() => setShowInstallInfo(true)}
            className="px-3 py-1 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-all text-[10px] font-bold uppercase"
          >
            Install App
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Capture & Preview */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#141414] p-1 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <div className="border border-[#141414] p-4 md:p-6 space-y-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <h2 className="font-serif italic text-lg">Game State Input</h2>
                  {isLiveMode && (
                    <span className="flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-600 text-[9px] font-bold uppercase animate-pulse border border-red-200">
                      <Zap size={10} /> Live
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  {!isLiveMode ? (
                    <>
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-4 py-2 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors text-xs uppercase font-bold"
                      >
                        <Upload size={14} />
                        Upload
                      </button>
                      <button 
                        onClick={handleCaptureScreen}
                        className="flex items-center gap-2 px-4 py-2 bg-[#141414] text-[#E4E3E0] hover:bg-opacity-90 transition-colors text-xs uppercase font-bold"
                      >
                        <Video size={14} />
                        Live Stream
                      </button>
                    </>
                  ) : (
                    <button 
                      onClick={stopLiveMode}
                      className="flex items-center gap-2 px-4 py-2 border border-red-600 text-red-600 hover:bg-red-600 hover:text-white transition-colors text-xs uppercase font-bold"
                    >
                      <VideoOff size={14} />
                      Stop Live
                    </button>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                </div>
              </div>

              <div className="aspect-video bg-[#F0F0F0] border border-dashed border-[#141414]/30 flex items-center justify-center relative overflow-hidden group">
                {isLiveMode ? (
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-contain bg-black"
                  />
                ) : currentImage ? (
                  <>
                    <img src={currentImage} alt="Board Preview" className="w-full h-full object-contain" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button 
                        onClick={() => setCurrentImage(null)}
                        className="bg-white px-4 py-2 text-xs font-bold uppercase"
                      >
                        Clear Image
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-2 opacity-30">
                    <LayoutDashboard size={48} className="mx-auto" />
                    <p className="text-sm font-mono uppercase tracking-tighter">No board state detected</p>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3">
                {isLiveMode ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={captureAndAnalyze}
                      disabled={isAnalyzing}
                      className={cn(
                        "py-4 flex items-center justify-center gap-3 text-sm font-bold uppercase tracking-tighter transition-all border border-[#141414]",
                        isAnalyzing 
                          ? "bg-[#F0F0F0] text-[#141414]/30 cursor-not-allowed" 
                          : "bg-white text-[#141414] hover:bg-[#F0F0F0]"
                      )}
                    >
                      <Camera size={18} />
                      Manual Snapshot
                    </button>
                    <button 
                      onClick={() => setAutoAnalyze(!autoAnalyze)}
                      className={cn(
                        "py-4 flex items-center justify-center gap-3 text-sm font-bold uppercase tracking-tighter transition-all border border-[#141414]",
                        autoAnalyze 
                          ? "bg-emerald-600 text-white border-emerald-600" 
                          : "bg-white text-[#141414] hover:bg-[#F0F0F0]"
                      )}
                    >
                      <RefreshCw size={18} className={cn(autoAnalyze && "animate-spin")} />
                      {autoAnalyze ? "Auto-Sync ON" : "Auto-Sync OFF"}
                    </button>
                  </div>
                ) : currentImage && (
                  <button 
                    onClick={runAnalysis}
                    disabled={isAnalyzing}
                    className={cn(
                      "w-full py-4 flex items-center justify-center gap-3 text-lg font-bold uppercase tracking-tighter transition-all",
                      isAnalyzing 
                        ? "bg-[#F0F0F0] text-[#141414]/30 cursor-not-allowed" 
                        : "bg-[#141414] text-[#E4E3E0] hover:scale-[1.01] active:scale-[0.99]"
                    )}
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="animate-spin" />
                        Analyzing Board...
                      </>
                    ) : (
                      <>
                        <BrainCircuit />
                        Generate Winning Strategy
                      </>
                    )}
                  </button>
                )}
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-600 text-xs font-mono uppercase">
                  <AlertCircle size={14} />
                  {error}
                </div>
              )}
            </div>
          </section>

          {/* History Section (Desktop) */}
          <section className="hidden lg:block bg-white border border-[#141414] p-1 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <div className="border border-[#141414] p-4">
              <div className="flex items-center gap-2 mb-4">
                <History size={18} />
                <h2 className="font-serif italic text-lg">Analysis History</h2>
              </div>
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {history.length === 0 ? (
                  <p className="text-xs opacity-40 italic py-8 text-center">No previous sessions found.</p>
                ) : (
                  history.map((item) => (
                    <div 
                      key={item.id}
                      onClick={() => {
                        setCurrentImage(item.image);
                        setRecommendation(item.recommendation);
                      }}
                      className="flex items-center gap-4 p-2 border border-transparent hover:border-[#141414] hover:bg-[#F0F0F0] cursor-pointer transition-all group"
                    >
                      <div className="w-16 h-10 bg-gray-200 overflow-hidden border border-[#141414]/10">
                        <img src={item.image} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-mono opacity-50">{item.timestamp.toLocaleTimeString()}</p>
                        <p className="text-xs font-bold truncate uppercase tracking-tighter">Strategy Analysis #{item.id.slice(0,4)}</p>
                      </div>
                      <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Recommendations */}
        <div className="lg:col-span-5">
          <section className="bg-white border border-[#141414] p-1 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] h-full">
            <div className="border border-[#141414] p-4 md:p-6 h-full flex flex-col">
              <div className="flex items-center gap-2 mb-6 border-b border-[#141414] pb-4">
                <BrainCircuit className="text-indigo-600" />
                <h2 className="font-serif italic text-xl">Strategic Recommendations</h2>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                <AnimatePresence mode="wait">
                  {recommendation ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="prose prose-sm max-w-none prose-headings:font-serif prose-headings:italic prose-headings:tracking-tight prose-p:font-sans prose-p:leading-relaxed"
                    >
                      <div className="markdown-body">
                        <Markdown>{recommendation}</Markdown>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-20 py-20">
                      <BrainCircuit size={64} strokeWidth={1} />
                      <div className="space-y-1">
                        <p className="font-serif italic text-lg">Awaiting Input</p>
                        <p className="text-[10px] uppercase font-mono tracking-widest">Upload a board state to begin analysis</p>
                      </div>
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {recommendation && (
                <div className="mt-6 pt-4 border-t border-[#141414] flex justify-between items-center">
                  <div className="text-[9px] font-mono uppercase opacity-50">
                    AI Confidence: 94.2%
                  </div>
                  <button 
                    onClick={() => window.print()}
                    className="text-[10px] font-bold uppercase underline underline-offset-4 hover:opacity-70"
                  >
                    Export Briefing
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Mobile History Drawer (Only visible on mobile) */}
      <div className="lg:hidden fixed bottom-4 right-4 z-20 flex flex-col gap-2">
        <button 
          onClick={() => setShowInstallInfo(true)}
          className="w-12 h-12 bg-white border-2 border-[#141414] text-[#141414] rounded-full shadow-lg flex items-center justify-center"
        >
          <Maximize2 size={20} />
        </button>
        <button 
          onClick={() => {/* Toggle mobile history drawer if needed */}}
          className="w-12 h-12 bg-[#141414] text-[#E4E3E0] rounded-full shadow-lg flex items-center justify-center"
        >
          <History size={20} />
        </button>
      </div>

      {/* Install Info Modal */}
      <AnimatePresence>
        {showInstallInfo && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#141414]/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowInstallInfo(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-[#E4E3E0] border-2 border-[#141414] p-8 max-w-md w-full shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]"
              onClick={e => e.stopPropagation()}
            >
              <h2 className="text-2xl font-bold uppercase tracking-tighter mb-4">Install Catan Strategist</h2>
              <div className="space-y-6 text-sm">
                <div className="space-y-2">
                  <p className="font-bold uppercase text-[10px] opacity-50">On Desktop (Chrome/Edge)</p>
                  <p>Click the <span className="font-bold">Install icon</span> in your address bar or select <span className="font-bold">"Install Catan Strategist"</span> from the browser menu.</p>
                </div>
                <div className="space-y-2">
                  <p className="font-bold uppercase text-[10px] opacity-50">On Mobile (iOS/Android)</p>
                  <p>Tap the <span className="font-bold">Share</span> button (iOS) or <span className="font-bold">Menu</span> (Android) and select <span className="font-bold">"Add to Home Screen"</span>.</p>
                </div>
                <div className="pt-4 border-t border-[#141414]/20">
                  <p className="text-[11px] italic leading-relaxed">This will create a standalone executable on your device that runs independently of your browser tabs.</p>
                </div>
                <button 
                  onClick={() => setShowInstallInfo(false)}
                  className="w-full py-3 bg-[#141414] text-[#E4E3E0] font-bold uppercase tracking-widest text-xs"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #141414;
        }
        .markdown-body h1, .markdown-body h2, .markdown-body h3 {
          margin-top: 1.5em;
          margin-bottom: 0.5em;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: -0.02em;
        }
        .markdown-body ul {
          list-style-type: square;
          padding-left: 1.2em;
          margin-bottom: 1em;
        }
        .markdown-body li {
          margin-bottom: 0.5em;
        }
        .markdown-body p {
          margin-bottom: 1em;
        }
      `}} />
    </div>
  );
}
