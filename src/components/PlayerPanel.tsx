import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PlaybackMessage, PlaybackHistory } from '../types';
import AudioVisualizer from './AudioVisualizer';
import { Volume2, VolumeX, Radio, History, Music, Activity, Bell, HelpCircle } from 'lucide-react';

export default function PlayerPanel() {
  const [currentAudio, setCurrentAudio] = useState<{
    id?: string;
    title: string;
    filename: string;
    speechText: string;
    mode: 'file' | 'speech' | 'idle';
  }>({
    title: 'Aguardando Chamada...',
    filename: '',
    speechText: '',
    mode: 'idle',
  });

  const [statusText, setStatusText] = useState<'Aguardando' | 'Carregando' | 'Tocando Campainha' | 'Tocando Áudio' | 'Falando Anúncio'>('Aguardando');
  const [soundColor, setSoundColor] = useState<string>('blue');
  const [volume, setVolume] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [history, setHistory] = useState<PlaybackHistory[]>([]);
  const [activeChannelName] = useState<string>('hmmb_audio_channel');
  const [useForceTts, setUseForceTts] = useState<boolean>(false);
  const [playPreChime, setPlayPreChime] = useState<boolean>(true);
  
  // Audio nodes & speech refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chimeRef = useRef<HTMLAudioElement | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  // Initialize Audio Objects
  useEffect(() => {
    audioRef.current = new Audio();
    chimeRef.current = new Audio('campainha.mp3');
    
    // Configure volumes
    audioRef.current.volume = volume;
    chimeRef.current.volume = volume;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (chimeRef.current) {
        chimeRef.current.pause();
        chimeRef.current = null;
      }
    };
  }, []);

  // Sync Volume
  useEffect(() => {
    const currentVol = isMuted ? 0 : volume;
    if (audioRef.current) audioRef.current.volume = currentVol;
    if (chimeRef.current) chimeRef.current.volume = currentVol;
  }, [volume, isMuted]);

  // Voice Speech Synth Utility
  const speakText = (text: string, onEndCallback: () => void) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis not supported');
      onEndCallback();
      return;
    }

    // Cancel existing speeches
    window.speechSynthesis.cancel();

    if (!text) {
      onEndCallback();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    
    // Find a Portuguese voice (preferably female/natural neural if available)
    const voices = window.speechSynthesis.getVoices();
    const ptVoice = voices.find(v => v.lang.startsWith('pt-BR') || v.lang.startsWith('pt_BR'));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }
    
    utterance.volume = isMuted ? 0 : volume;
    // Set slightly slower rate for hospital broadcasts to ensure legibility
    utterance.rate = 0.95; 
    utterance.pitch = 1.05;

    utterance.onend = () => {
      onEndCallback();
    };

    utterance.onerror = (e) => {
      console.error('Speech error', e);
      onEndCallback();
    };

    window.speechSynthesis.speak(utterance);
  };

  // Add event log
  const addToHistory = (title: string, mode: 'file' | 'speech') => {
    const newLog: PlaybackHistory = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      timestamp: new Date().toLocaleTimeString('pt-BR'),
      status: 'playing',
      mode
    };
    setHistory(prev => [newLog, ...prev.slice(0, 9)]);
  };

  const updateLatestHistoryStatus = (status: 'completed' | 'stopped') => {
    setHistory(prev => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      copy[0] = { ...copy[0], status };
      return copy;
    });
  };

  // STOP ALL PLAYBACK
  const stopAllPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (chimeRef.current) {
      chimeRef.current.pause();
      chimeRef.current.currentTime = 0;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    updateLatestHistoryStatus('stopped');
    setCurrentAudio({ title: 'Aguardando Chamada...', filename: '', speechText: '', mode: 'idle' });
    setStatusText('Aguardando');
  };

  // PROCESS PLAY AUDIO REQUEST
  const triggerAudioPlay = async (data: {
    audioId?: string;
    title?: string;
    filename?: string;
    speechText?: string;
    playChime?: boolean;
    useTts?: boolean;
    audioData?: string;
  }) => {
    // 1. Stop current
    stopAllPlayback();

    const title = data.title || 'Anúncio Personalizado';
    const filename = data.filename || '';
    const speechText = data.speechText || '';
    const audioData = data.audioData || '';
    const shouldChime = data.playChime !== undefined ? data.playChime : playPreChime;
    const forceTts = data.useTts !== undefined ? data.useTts : useForceTts;

    // Detect color for visualizer
    let color = 'blue';
    if (title.toLowerCase().includes('emergência') || title.toLowerCase().includes('samu') || title.toLowerCase().includes('urgente')) {
      color = 'rose';
    } else if (title.toLowerCase().includes('médico') || title.toLowerCase().includes('enfermeira')) {
      color = 'indigo';
    } else if (title.toLowerCase().includes('máscara') || title.toLowerCase().includes('carro') || title.toLowerCase().includes('corredor')) {
      color = 'amber';
    } else if (title.toLowerCase().includes('medicação') || title.toLowerCase().includes('acompanhante')) {
      color = 'teal';
    }
    setSoundColor(color);

    // Sequence function
    const playTargetAudio = () => {
      // Force TTS if directed, or if we have neither a preset file nor custom audioData
      if (forceTts || (!filename && !audioData) || filename === 'silencio.mp3' || filename === 'campainha.mp3') {
        // Run Voice TTS
        if (speechText) {
          setCurrentAudio({
            id: data.audioId,
            title,
            filename,
            speechText,
            mode: 'speech',
          });
          setStatusText('Falando Anúncio');
          addToHistory(title, 'speech');
          
          speakText(speechText, () => {
            setCurrentAudio({ title: 'Aguardando Chamada...', filename: '', speechText: '', mode: 'idle' });
            setStatusText('Aguardando');
            updateLatestHistoryStatus('completed');
          });
        } else {
          // Empty or silent
          setCurrentAudio({ title: 'Aguardando Chamada...', filename: '', speechText: '', mode: 'idle' });
          setStatusText('Aguardando');
        }
      } else {
        // Run native file playback
        if (audioRef.current) {
          setCurrentAudio({
            id: data.audioId,
            title,
            filename: filename || 'custom_upload.mp3',
            speechText,
            mode: 'file',
          });
          setStatusText('Carregando');
          addToHistory(title, 'file');

          audioRef.current.src = audioData || filename;
          audioRef.current.currentTime = 0;

          audioRef.current.play()
            .then(() => {
              setStatusText('Tocando Áudio');
              if (audioRef.current) {
                audioRef.current.onended = () => {
                  setCurrentAudio({ title: 'Aguardando Chamada...', filename: '', speechText: '', mode: 'idle' });
                  setStatusText('Aguardando');
                  updateLatestHistoryStatus('completed');
                };
              }
            })
            .catch((err) => {
              console.warn(`File playback failed or play blocked. Falling back to synthetic voice. Error:`, err);
              // Automatic intelligent speech fallback if MP3 fails to load/exists!
              if (speechText) {
                setStatusText('Falando Anúncio');
                speakText(speechText, () => {
                  setCurrentAudio({ title: 'Aguardando Chamada...', filename: '', speechText: '', mode: 'idle' });
                  setStatusText('Aguardando');
                  updateLatestHistoryStatus('completed');
                });
              } else {
                setCurrentAudio({ title: 'Erro de Arquivo (Vazio)', filename: '', speechText: '', mode: 'idle' });
                setStatusText('Aguardando');
                updateLatestHistoryStatus('stopped');
              }
            });
        }
      }
    };

    // Do chime first if needed
    if (shouldChime && filename !== 'campainha.mp3') {
      setStatusText('Tocando Campainha');
      if (chimeRef.current) {
        chimeRef.current.src = 'campainha.mp3';
        chimeRef.current.currentTime = 0;
        chimeRef.current.play()
          .then(() => {
            if (chimeRef.current) {
              chimeRef.current.onended = () => {
                // Short wait of 500ms then play main audio
                setTimeout(() => {
                  playTargetAudio();
                }, 400);
              };
            }
          })
          .catch((err) => {
            console.warn("Chime failed or blocked, proceeding directly to audio", err);
            // Fallback synthetically chime sound or proceed directly
            playTargetAudio();
          });
      } else {
        playTargetAudio();
      }
    } else {
      playTargetAudio();
    }
  };

  // Set up Broadcast Channel for real-time same-origin tab communication
  useEffect(() => {
    const channel = new BroadcastChannel(activeChannelName);
    broadcastChannelRef.current = channel;

    channel.onmessage = (event) => {
      const msg: PlaybackMessage = event.data;
      if (msg.type === 'play') {
        triggerAudioPlay(msg);
      } else if (msg.type === 'stop') {
        stopAllPlayback();
      } else if (msg.type === 'volume') {
        if (msg.volume !== undefined) {
          setVolume(msg.volume);
        }
      } else if (msg.type === 'ping') {
        // Answer live ping checks to prove player exists!
        channel.postMessage({ type: 'pong', timestamp: Date.now() });
      }
    };

    // Send initial alert to let channels know we are alive!
    channel.postMessage({ type: 'pong', timestamp: Date.now() });

    return () => {
      channel.close();
    };
  }, [playPreChime, useForceTts, volume, isMuted]);

  // Load Speech Voices to guarantee speech engines are ready
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      // Chrome requires voice loaded listener
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  const handleTestTts = () => {
    triggerAudioPlay({
      title: 'Auto-Teste do Sistema',
      filename: '',
      speechText: 'Atenção. Canal de áudio do Hospital Municipal funcionando com sucesso.',
      playChime: true,
      useTts: true
    });
  };

  const isSoundPlaying = currentAudio.mode !== 'idle' && statusText !== 'Aguardando';

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F0F0F0] flex flex-col justify-between relative overflow-hidden font-sans select-none" id="player-view-container">
      {/* Background Graphic Accent */}
      <div className="absolute top-[-100px] right-[-100px] w-[500px] h-[500px] bg-red-600 rounded-full blur-[160px] opacity-20 pointer-events-none"></div>
      <div className="absolute bottom-[-100px] left-[-100px] w-[400px] h-[400px] bg-blue-600 rounded-full blur-[140px] opacity-10 pointer-events-none"></div>

      {/* Header Bar */}
      <header className="flex flex-col sm:flex-row justify-between items-center px-6 md:px-10 pt-10 pb-6 border-b border-white/10 relative z-10 bg-black/40 backdrop-blur-md gap-4">
        <div className="flex items-center gap-4">
          <div className="relative flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500"></span>
          </div>
          <div className="flex flex-col text-center sm:text-left">
            <h1 className="text-xs font-black uppercase tracking-[0.3em] text-red-500 mb-1 leading-none">
              HMMB // AUDIO REPRODUCER INTERFACE
            </h1>
            <span className="text-3xl md:text-3xl font-black tracking-tighter text-white font-display uppercase italic">
              MASTER.REPRODUTOR_V2
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-white/5 px-6 py-2 rounded-full border border-white/15 text-xs font-mono">
          <span className="text-slate-350 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
            <Radio className="w-3 h-3 text-red-500 animate-pulse" />
            VIRTUAL CHANNEL: <strong className="text-white">hmmb_audio_channel</strong>
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-8 p-6 items-center relative z-10">
        
        {/* Visualizer Area (Col 1-7) */}
        <div className="md:col-span-7 flex flex-col items-center justify-center space-y-6">
          <AudioVisualizer isPlaying={isSoundPlaying} colorType={soundColor} />
          
          <div className="text-center w-full px-4">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-mono tracking-widest uppercase mb-4">
              <Activity className="w-3.5 h-3.5 animate-pulse text-red-500" />
              {statusText.toUpperCase()}
            </div>
            
            <AnimatePresence mode="wait">
              <motion.div
                key={currentAudio.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-3"
              >
                <h2 className="text-3xl md:text-4xl font-display font-black tracking-tight text-white uppercase italic">
                  {currentAudio.title}
                </h2>
                
                {currentAudio.speechText && isSoundPlaying && (
                  <p className="text-slate-300 text-xs md:text-sm max-w-xl mx-auto leading-relaxed italic bg-white/[0.03] py-3.5 px-5 rounded-xl border border-white/10 font-mono">
                    "{currentAudio.speechText}"
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Sidebar Controls & History (Col 8-12) */}
        <div className="md:col-span-5 flex flex-col space-y-6 self-stretch justify-center">
          
          {/* Audio Adjustments Panel */}
          <div className="bg-white/[0.02] border border-white/10 rounded-xl p-6 shadow-2xl space-y-5">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-red-500 flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-red-500" />
              PLAYER_OPTIONS
            </h3>

            {/* Volume bar */}
            <div className="space-y-2.5">
              <div className="flex justify-between text-[10px] text-slate-400 font-mono tracking-wider">
                <span>OUT: VOLUME CENTRAL ({Math.round(volume * 100)}%)</span>
                <span>{isMuted ? 'MUDO' : 'ATIVADO'}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-2.5 rounded-full border transition-all ${
                    isMuted 
                      ? 'bg-red-950/40 text-red-400 border-red-500/20' 
                      : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                  }`}
                  title="Mute"
                  id="btn-player-mute"
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value));
                    setIsMuted(false);
                  }}
                  className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-red-500"
                  id="vol-slider"
                />
              </div>
            </div>

            {/* Preferences Switches */}
            <div className="grid grid-cols-2 gap-3 text-[10px] font-mono uppercase tracking-wider">
              <div className="bg-white/[0.03] p-3 rounded-lg border border-white/5">
                <label className="flex flex-col gap-1.5 cursor-pointer">
                  <span className="text-slate-500 text-[9px] font-bold">CAMP. AUTOMÁTICA</span>
                  <div className="flex items-center justify-between">
                    <span className={playPreChime ? 'text-red-400' : 'text-slate-600'}>
                      {playPreChime ? 'ATIVADO' : 'INATIVO'}
                    </span>
                    <input
                      type="checkbox"
                      checked={playPreChime}
                      onChange={(e) => setPlayPreChime(e.target.checked)}
                      className="rounded border-white/30 text-red-500 bg-transparent focus:ring-0 accent-red-500 cursor-pointer w-3.5 h-3.5"
                      id="checkbox-pre-chime"
                    />
                  </div>
                </label>
              </div>

              <div className="bg-white/[0.03] p-3 rounded-lg border border-white/5">
                <label className="flex flex-col gap-1.5 cursor-pointer">
                  <span className="text-slate-500 text-[9px] font-bold">FORÇAR VOZ (TTS)</span>
                  <div className="flex items-center justify-between">
                    <span className={useForceTts ? 'text-red-400' : 'text-slate-600'}>
                      {useForceTts ? 'FORÇADO' : 'HÍBRIDO'}
                    </span>
                    <input
                      type="checkbox"
                      checked={useForceTts}
                      onChange={(e) => setUseForceTts(e.target.checked)}
                      className="rounded border-white/30 text-red-500 bg-transparent focus:ring-0 accent-red-500 cursor-pointer w-3.5 h-3.5"
                      id="checkbox-use-tts"
                    />
                  </div>
                </label>
              </div>
            </div>

            {/* Quick Self Diagnostic */}
            <div className="pt-2">
              <button
                onClick={handleTestTts}
                className="w-full text-center py-3 px-3 rounded-full bg-white/5 hover:bg-white border border-white/10 hover:text-black text-white text-[10px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer"
                id="btn-player-diagnostic"
              >
                <Bell className="w-3.5 h-3.5 text-red-500" />
                REALIZAR TESTE DE SAÍDA
              </button>
            </div>
          </div>

          {/* History Panel */}
          <div className="bg-white/[0.02] border border-white/10 rounded-xl p-5 flex-1 flex flex-col min-h-[220px] max-h-[320px] overflow-hidden">
            <h3 className="text-[10px] font-mono uppercase tracking-widest text-slate-500 flex items-center gap-2 mb-3">
              <History className="w-3.5 h-3.5 text-red-500" />
              LAST_PLAYED_LOG
            </h3>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-650 text-[10px] font-mono uppercase tracking-widest py-8 text-center space-y-2">
                  <Music className="w-5 h-5 text-slate-700" />
                  <p>[LOGS_VAZIO]</p>
                </div>
              ) : (
                history.map((item, index) => (
                  <div 
                    key={item.id} 
                    className={`flex items-center justify-between p-3 rounded-lg border text-[11px] font-mono ${
                      index === 0 && isSoundPlaying
                        ? 'bg-red-500/10 border-red-500/20 text-red-300'
                        : 'bg-white/[0.02] border-white/5 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden mr-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0 animate-pulse" />
                      <span className="truncate font-bold tracking-tight text-slate-200">{item.title}</span>
                    </div>
                    <div className="flex-shrink-0 flex items-center gap-2 text-[9px] font-mono">
                      <span className="bg-white/5 px-2 py-0.5 rounded text-slate-500 font-bold uppercase">
                        {item.mode === 'speech' ? 'VOZ' : 'ARQUIVO'}
                      </span>
                      <span>{item.timestamp}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          
        </div>
      </main>

      {/* Footer information */}
      <footer className="border-t border-white/10 bg-black/40 py-6 px-10 flex flex-col sm:flex-row justify-between items-center text-[10px] font-mono uppercase tracking-[0.2em] text-white/45 relative z-10 gap-2">
        <div className="flex items-center gap-1.5 text-center sm:text-left">
          <HelpCircle className="w-4 h-4 text-slate-650 flex-shrink-0" />
          <span>Mantenha esta aba aberta com o volume ativo para escutar as chamadas.</span>
        </div>
        <div className="mt-2 sm:mt-0 text-center">
          © 2026 HMMB // AVENUE AUDIO ENGINE
        </div>
      </footer>
    </div>
  );
}
