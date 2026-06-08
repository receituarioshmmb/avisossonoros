import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AUDIO_LIST } from '../data/audios';
import { AudioItem, PlaybackMessage } from '../types';
import { 
  Play, 
  Square, 
  Search, 
  Settings, 
  Sliders, 
  Volume2, 
  VolumeX, 
  ExternalLink, 
  Megaphone, 
  Clock, 
  Info, 
  Filter, 
  Sparkles, 
  PlusCircle, 
  FileText,
  UserCheck,
  CheckCircle,
  HelpCircle,
  Trash2,
  Upload
} from 'lucide-react';

export default function ControllerPanel() {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playChimePref, setPlayChimePref] = useState<boolean>(true);
  const [useForceTtsPref, setUseForceTtsPref] = useState<boolean>(false);
  const [localHistory, setLocalHistory] = useState<Array<{ id: string; title: string; time: string; text: string }>>([]);
  const [isPlayerActive, setIsPlayerActive] = useState<boolean>(false);
  const [lastCheckTime, setLastCheckTime] = useState<number>(Date.now());
  const [customText, setCustomText] = useState<string>('');
  
  // Custom TTS Presets
  const [customRole, setCustomRole] = useState<string>('Médico');
  const [customTarget, setCustomTarget] = useState<string>('');
  const [customPlace, setCustomPlace] = useState<string>('Consultório do Pronto Socorro');

  // Custom uploaded audios state
  const [customAudios, setCustomAudios] = useState<AudioItem[]>(() => {
    try {
      const stored = localStorage.getItem('hmmb_custom_audios');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  // Drag and drop states
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedBase64, setUploadedBase64] = useState<string>('');
  const [newAudioTitle, setNewAudioTitle] = useState<string>('');
  const [newAudioCategory, setNewAudioCategory] = useState<'geral' | 'alerta' | 'urgencia' | 'equipe' | 'pacientes'>('geral');
  const [newAudioSpeech, setNewAudioSpeech] = useState<string>('');
  const [newAudioDesc, setNewAudioDesc] = useState<string>('');

  // Persist custom audios list to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('hmmb_custom_audios', JSON.stringify(customAudios));
    } catch (e) {
      console.error('Error saving custom audios', e);
    }
  }, [customAudios]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processAudioFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processAudioFile(e.target.files[0]);
    }
  };

  const processAudioFile = (file: File) => {
    if (!file.type.startsWith('audio/') && !file.name.endsWith('.mp3')) {
      alert('Por favor, envie apenas arquivos de áudio .mp3');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setUploadedBase64(event.target.result as string);
        setUploadedFileName(file.name);
        const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
        setNewAudioTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCustomAudio = () => {
    if (!uploadedBase64 || !newAudioTitle.trim()) return;

    const newItem: AudioItem = {
      id: 'custom_' + Date.now(),
      title: newAudioTitle,
      filename: uploadedFileName || 'custom_upload.mp3',
      category: newAudioCategory,
      description: newAudioDesc.trim() || 'Áudio personalizado transmitido via arquivo local',
      speechText: newAudioSpeech.trim(),
      color: getCategoryColor(newAudioCategory),
      audioData: uploadedBase64
    };

    setCustomAudios(prev => [newItem, ...prev]);
    
    // Clear form
    setUploadedBase64('');
    setUploadedFileName('');
    setNewAudioTitle('');
    setNewAudioSpeech('');
    setNewAudioDesc('');
  };

  const handleDeleteCustomAudio = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering play
    setCustomAudios(prev => prev.filter(item => item.id !== id));
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'urgencia': return 'rose';
      case 'alerta': return 'amber';
      case 'equipe': return 'indigo';
      case 'pacientes': return 'teal';
      default: return 'blue';
    }
  };

  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  // Set up Broadcast Channel for dispatching playback signals
  useEffect(() => {
    const channel = new BroadcastChannel('hmmb_audio_channel');
    broadcastChannelRef.current = channel;

    // Listen for replies to check if player window is active
    channel.onmessage = (event) => {
      const msg = event.data;
      if (msg.type === 'pong') {
        setIsPlayerActive(true);
        setLastCheckTime(Date.now());
      }
    };

    // Ping check
    const interval = setInterval(() => {
      channel.postMessage({ type: 'ping', timestamp: Date.now() });
      // If no reply after 4 seconds, mark as offline/inactive
      if (Date.now() - lastCheckTime > 5000) {
        setIsPlayerActive(false);
      }
    }, 3000);

    return () => {
      clearInterval(interval);
      channel.close();
    };
  }, [lastCheckTime]);

  // Sync volume level to player whenever it changes
  useEffect(() => {
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'volume',
        volume: isMuted ? 0 : volume,
        timestamp: Date.now()
      });
    }
  }, [volume, isMuted]);

  // Handle Play Request
  const handlePlayAudio = (item: Partial<AudioItem> & { speechText: string }) => {
    if (broadcastChannelRef.current) {
      const playMsg: PlaybackMessage = {
        type: 'play',
        audioId: item.id || 'custom',
        title: item.title || 'Anúncio Personalizado',
        filename: item.filename || '',
        speechText: item.speechText,
        volume: isMuted ? 0 : volume,
        playChime: playChimePref,
        useTts: useForceTtsPref,
        audioData: item.audioData,
        timestamp: Date.now()
      };
      
      broadcastChannelRef.current.postMessage(playMsg);

      // Save to local history list
      const newHistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        title: item.title || 'Anúncio Customizado',
        time: new Date().toLocaleTimeString('pt-BR'),
        text: item.speechText || 'Apenas áudio do arquivo'
      };
      setLocalHistory(prev => [newHistoryItem, ...prev.slice(0, 4)]);
    }
  };

  // Handle Stop Request
  const handleStopAll = () => {
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'stop',
        timestamp: Date.now()
      });
    }
  };

  // Trigger Custom Template Announcement
  const handlePlayCustomAnnouncement = () => {
    let fullText = '';
    let title = '';
    
    if (customText.trim()) {
      fullText = customText;
      title = 'Aviso de Voz';
    } else {
      if (!customTarget.trim()) return;
      fullText = `Atenção: solicita-se ao ${customRole}, senhor ou senhora ${customTarget}, comparecer imediatamente ao ${customPlace}.`;
      title = `Chamado: ${customRole}`;
    }

    handlePlayAudio({
      id: 'custom_tts',
      title: title,
      filename: '', // Force speech
      category: 'geral',
      description: 'Anúncio digitado manualmente',
      speechText: fullText,
      color: 'indigo'
    });

    setCustomText('');
    setCustomTarget('');
  };

  // Set quick preset text
  const applyQuickPreset = (presetText: string) => {
    setCustomText(presetText);
  };

  const fullAudioList = [...AUDIO_LIST, ...customAudios];

  // Categories translation and styling
  const categories = [
    { value: 'todos', label: 'Todos os Áudios', count: fullAudioList.length },
    { value: 'geral', label: 'Gerais', count: fullAudioList.filter(a => a.category === 'geral').length },
    { value: 'alerta', label: 'Alertas', count: fullAudioList.filter(a => a.category === 'alerta').length },
    { value: 'urgencia', label: 'Urgências', count: fullAudioList.filter(a => a.category === 'urgencia').length },
    { value: 'equipe', label: 'Equipe de Plantão', count: fullAudioList.filter(a => a.category === 'equipe').length },
    { value: 'pacientes', label: 'Pacientes & Sala de Espera', count: fullAudioList.filter(a => a.category === 'pacientes').length },
  ];

  // Filter list
  const filteredAudios = fullAudioList.filter(audio => {
    const matchesSearch = 
      audio.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      audio.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      audio.speechText.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'todos' || audio.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Open the sound reproduction window
  const handleOpenPlayerWindow = () => {
    // Correctly opens the current URL with ?mode=player in a new browser window
    const playerUrl = window.location.origin + window.location.pathname + "?mode=player";
    window.open(playerUrl, 'HMMB_Audio_Player', 'width=1000,height=680,scrollbars=yes,resizable=yes');
  };

  // Style helpers for item cards
  const getCardColorClass = (category: string) => {
    switch (category) {
      case 'rose':
      case 'urgencia':
        return 'hover:border-red-500 border-l-[3px] border-l-red-500 bg-white/[0.03] border-white/10 text-white';
      case 'amber':
      case 'alerta':
        return 'hover:border-amber-500 border-l-[3px] border-l-amber-500 bg-white/[0.03] border-white/10 text-white';
      case 'emerald':
        return 'hover:border-emerald-500 border-l-[3px] border-l-emerald-500 bg-white/[0.03] border-white/10 text-white';
      case 'indigo':
      case 'equipe':
        return 'hover:border-indigo-500 border-l-[3px] border-l-indigo-500 bg-white/[0.03] border-white/10 text-white';
      case 'teal':
      case 'pacientes':
        return 'hover:border-teal-400 border-l-[3px] border-l-teal-400 bg-white/[0.03] border-white/10 text-white';
      default:
        return 'hover:border-red-500 border-l-[3px] border-l-red-500 bg-white/[0.03] border-white/10 text-white';
    }
  };

  const getBadgeColor = (category: string) => {
    switch (category) {
      case 'urgencia':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'alerta':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'equipe':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'pacientes':
        return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
      default:
        return 'bg-white/5 text-white/60 border-white/10';
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F0F0F0] flex flex-col relative overflow-hidden font-sans select-none" id="controller-view-container">
      {/* Background Graphic Accent */}
      <div className="absolute top-[-100px] right-[-100px] w-[500px] h-[500px] bg-red-600 rounded-full blur-[160px] opacity-20 pointer-events-none"></div>
      <div className="absolute bottom-[-100px] left-[-100px] w-[400px] h-[400px] bg-blue-600 rounded-full blur-[140px] opacity-10 pointer-events-none"></div>

      {/* Top Banner Hospital Branding */}
      <header className="flex flex-col md:flex-row justify-between items-center px-6 md:px-10 pt-10 pb-6 border-b border-white/10 relative z-10 bg-black/40 backdrop-blur-md gap-4">
        <div className="flex flex-col text-center md:text-left">
          <h1 className="text-xs font-black uppercase tracking-[0.3em] text-red-500 mb-1 leading-none">
            HMMB // AUDIO SYSTEM INTERFACE
          </h1>
          <span className="text-3xl md:text-4xl font-black tracking-tighter text-white font-display uppercase italic">
            MASTER.CONTROLLER_V2
          </span>
          <span className="text-[10px] font-mono text-slate-400 mt-1 uppercase tracking-wider">
            Hospital Municipal Dr. Waldemar Tebaldi
          </span>
        </div>

        {/* Connection Status & Trigger Link */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <div className={`px-6 py-2 rounded-full border text-xs font-mono flex items-center justify-center gap-2.5 transition-all w-full sm:w-auto ${
            isPlayerActive 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
              : 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isPlayerActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="tracking-widest uppercase text-[10px] font-bold">
              SYNC STATUS: {isPlayerActive ? 'ACTIVE' : 'STANDBY'}
            </span>
          </div>

          <button
            onClick={handleOpenPlayerWindow}
            className="w-full sm:w-auto px-6 py-3 border border-white/20 rounded-full bg-white text-black hover:bg-red-500 hover:text-white hover:border-transparent transition-all text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer shadow-lg transform active:scale-98"
            id="btn-open-player"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            LAUNCH REMOTE WINDOW
          </button>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        
        {/* Left Side: Category Filter & Audio Buttons Grid (Col 1-8) */}
        <div className="lg:col-span-8 flex flex-col space-y-6">
          
          {/* Real-time search and settings quick actions */}
          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 flex flex-col lg:flex-row items-center justify-between gap-6 relative z-10 backdrop-blur-sm shadow-xl">
            {/* Search Input */}
            <div className="relative w-full lg:max-w-md">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4 text-red-500" />
              </span>
              <input
                type="text"
                placeholder="PROCURAR COMUNICADOS..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 text-xs bg-white/5 border border-white/10 rounded-xl focus:border-red-500 focus:bg-[#121212] focus:ring-1 focus:ring-red-500/20 outline-none transition-all placeholder:text-white/30 text-white font-mono uppercase tracking-widest"
                id="search-input"
              />
            </div>

            {/* Quick config options */}
            <div className="flex flex-wrap items-center gap-4 self-stretch lg:self-auto justify-center lg:justify-end text-[10px] font-mono text-slate-350">
              <label className="flex items-center gap-2 cursor-pointer bg-white/5 px-4 py-2.5 rounded-full border border-white/10 hover:bg-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={playChimePref}
                  onChange={(e) => setPlayChimePref(e.target.checked)}
                  className="rounded border-white/30 text-red-500 bg-transparent focus:ring-0 accent-red-500 cursor-pointer w-3.5 h-3.5"
                  id="pref-chime-checkbox"
                />
                <span className="tracking-widest uppercase">CAMP. ANTES</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer bg-white/5 px-4 py-2.5 rounded-full border border-white/10 hover:bg-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={useForceTtsPref}
                  onChange={(e) => setUseForceTtsPref(e.target.checked)}
                  className="rounded border-white/30 text-red-500 bg-transparent focus:ring-0 accent-red-500 cursor-pointer w-3.5 h-3.5"
                  id="pref-tts-checkbox"
                />
                <span className="tracking-widest uppercase">FORÇAR VOZ (TTS)</span>
              </label>
            </div>
          </div>

          {/* Categories Tab Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none relative z-10" id="categories-tabs">
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-5 py-2.5 text-[9px] font-mono tracking-widest uppercase rounded-full whitespace-nowrap border transition-all cursor-pointer ${
                  selectedCategory === cat.value
                    ? 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/20'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {cat.label} 
                <span className={`inline-block ml-2 px-2 py-0.5 text-[9px] font-bold rounded-full ${
                  selectedCategory === cat.value ? 'bg-black/30 text-white' : 'bg-white/10 text-slate-300'
                }`}>
                  {cat.count}
                </span>
              </button>
            ))}
          </div>

          {/* Audio Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="audio-grid">
            <AnimatePresence mode="popLayout">
              {filteredAudios.map((audio) => (
                <motion.div
                  key={audio.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className={`border rounded-xl p-5 flex flex-col justify-between transition-all group relative overflow-hidden backdrop-blur-md ${getCardColorClass(audio.category)}`}
                  style={{ borderWidth: '1px' }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1 mb-3">
                      <span className={`px-2.5 py-0.5 text-[8px] font-mono tracking-widest uppercase items-center rounded-sm border ${getBadgeColor(audio.category)}`}>
                        {audio.category.toUpperCase()}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-300 transition-colors">
                          {audio.filename}
                        </span>
                        {audio.id.startsWith('custom_') && (
                          <button
                            onClick={(e) => handleDeleteCustomAudio(audio.id, e)}
                            className="p-1 hover:bg-red-500/20 hover:text-red-400 rounded text-slate-550 hover:text-red-500 transition-all cursor-pointer flex items-center justify-center"
                            title="Remover comunicado personalizado"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="font-display font-medium text-lg leading-tight tracking-tight text-white group-hover:text-red-400 transition-colors">
                      {audio.title}
                    </h3>
                    <p className="text-slate-400 text-xs mt-2 line-clamp-2 leading-relaxed">
                      {audio.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-500 max-w-[150px] md:max-w-[200px] truncate italic" title={audio.speechText}>
                      "{audio.speechText || 'Apenas melodia'}"
                    </span>

                    <button
                      onClick={() => handlePlayAudio(audio)}
                      className="px-5 py-2 hover:bg-white bg-white/10 border border-white/15 hover:text-black text-white text-[10px] font-black uppercase tracking-wider rounded-full flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                      id={`btn-play-${audio.id}`}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      TOCAR
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {filteredAudios.length === 0 && (
              <div className="col-span-full py-20 bg-white/[0.02] rounded-xl border border-dashed border-white/10 text-center text-slate-500">
                <Info className="w-8 h-8 text-slate-650 mx-auto mb-3" />
                <p className="text-xs font-mono uppercase tracking-widest">NENHUM COMUNICADO ENCONTRADO</p>
                <button 
                  onClick={() => { setSearchQuery(''); setSelectedCategory('todos'); }}
                  className="text-xs text-red-500 hover:underline mt-2 font-semibold font-mono uppercase tracking-wider"
                >
                  LIMPAR FILTROS
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Global Master Controls & Custom TTS Call Creator (Col 9-12) */}
        <div className="lg:col-span-4 flex flex-col space-y-6">

          {/* Master Output HUD */}
          <div className="bg-[#0A0A0A] text-white rounded-xl p-6 shadow-2xl border border-white/10 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500 rounded-full blur-3xl opacity-5 pointer-events-none"></div>
            
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-red-500 flex items-center gap-2">
                <Sliders className="w-4 h-4" />
                OUTPUT_CONTROL
              </h3>
              <CheckCircle className={`w-4 h-4 ${isPlayerActive ? 'text-emerald-400' : 'text-slate-600'}`} />
            </div>

            {/* Master Stop Button */}
            <button
              onClick={handleStopAll}
              className="w-full py-4 px-4 bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-widest text-xs rounded-full flex items-center justify-center gap-2.5 cursor-pointer shadow-xl transition-all active:scale-98"
              id="btn-master-stop"
            >
              <Square className="w-4 h-4 fill-white animate-pulse" />
              PARAR TODOS OS ÁUDIOS
            </button>

            {/* Sync Volume controls */}
            <div className="pt-4 space-y-2.5 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono tracking-wider">
                <span>VOL: TRANSMISSÃO DE ÁUDIO</span>
                <span className="font-bold text-red-400">{Math.round(volume * 100)}%</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-2.5 rounded-full border transition-all ${
                    isMuted 
                      ? 'bg-red-950/40 text-red-400 border-red-500/20' 
                      : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                  }`}
                  id="btn-controller-mute"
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
                  id="volume-slider-input"
                />
              </div>
            </div>
          </div>

          {/* Advanced Paging Generator (Custom Dynamic TTS) */}
          <div className="bg-white/[0.02] border border-white/10 rounded-xl p-6 flex flex-col space-y-5 relative">
            <div>
              <div className="text-xs font-black uppercase tracking-[0.2em] text-red-500 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                VIRTUAL_ANNOUNCER
              </div>
              <p className="text-[11px] text-slate-400 mt-1 uppercase tracking-wider font-mono">
                Transmissor Personalizado por Voz (TTS)
              </p>
            </div>

            {/* Form Presets Generator */}
            <div className="bg-white/[0.03] rounded-xl p-4 border border-white/10 space-y-4">
              <span className="text-[9px] font-mono font-bold text-red-400 uppercase tracking-widest block">
                [ GERADOR DE CHAMADA RÁPIDA ]
              </span>

              {/* Role Select */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5 font-bold">Cargo / Título</label>
                  <select
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    className="w-full bg-[#121212] text-white border border-white/10 px-3 py-2 rounded-lg outline-none font-mono text-[11px] h-10 cursor-pointer"
                    id="custom-role-select"
                  >
                    <option value="Médico">Médico(a)</option>
                    <option value="Médico de Plantão">Médico Plantonista</option>
                    <option value="Enfermeiro">Enfermeiro(a)</option>
                    <option value="Paciente">Paciente</option>
                    <option value="Acompanhante">Acompanhante</option>
                    <option value="Colaborador">Colaborador(a)</option>
                    <option value="Dr.">Doutor(a)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5 font-bold">Destino</label>
                  <select
                    value={customPlace}
                    onChange={(e) => setCustomPlace(e.target.value)}
                    className="w-full bg-[#121212] text-white border border-white/10 px-3 py-2 rounded-lg text-[11px] outline-none font-mono h-10 cursor-pointer"
                    id="custom-place-select"
                  >
                    <option value="Consultório do Pronto-Socorro">Consultório PS</option>
                    <option value="Sala de Triagem">Triagem</option>
                    <option value="Guichê de Atendimento">Recepção</option>
                    <option value="Isolamento">Ala de Isolamento</option>
                    <option value="Fisioterapia">Fisioterapia</option>
                    <option value="Balcão da Assistência Social">Serviço Social</option>
                  </select>
                </div>
              </div>

              {/* Patient/Staff Name */}
              <div>
                <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5 font-bold">Nome Completo</label>
                <input
                  type="text"
                  placeholder="Carlos Eduardo da Silva"
                  value={customTarget}
                  onChange={(e) => setCustomTarget(e.target.value)}
                  className="w-full text-xs bg-[#121212] text-white border border-white/10 px-3 py-2.5 rounded-lg outline-none focus:border-red-500 transition-all font-mono"
                  id="custom-target-input"
                />
              </div>

              <button
                onClick={handlePlayCustomAnnouncement}
                disabled={!customTarget.trim()}
                className="w-full py-3 bg-red-500 hover:bg-red-650 disabled:bg-white/5 border border-transparent disabled:border-white/5 text-white disabled:text-slate-500 font-bold uppercase tracking-widest text-[10px] rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-98"
                id="btn-play-template-tts"
              >
                <UserCheck className="w-3.5 h-3.5" />
                TRANSMITIR INTEGRADO
              </button>
            </div>

            {/* Custom Input Textarea */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>DIGITAÇÃO LIVRE:</span>
                {customText && (
                  <button 
                    onClick={() => setCustomText('')} 
                    className="text-[9px] text-red-500 hover:underline hover:text-red-400 cursor-pointer font-bold"
                  >
                    [LIMPAR]
                  </button>
                )}
              </label>
              <textarea
                placeholder="Exemplo de digitação: Atenção total ao painel do pronto atendimento..."
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                rows={3}
                className="w-full text-xs p-3.5 bg-[#121212] text-white border border-white/10 rounded-xl focus:border-red-500 transition-all outline-none font-mono"
                id="custom-announcement-textarea"
              />
            </div>

            {/* Micro Quick Presets */}
            <div className="space-y-2">
              <span className="text-[9px] text-slate-500 block font-mono uppercase tracking-widest">ATALHOS_RÁPIDOS:</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyQuickPreset('Favor fechar as janelas do corredor para proteção contra ventos fortes.')}
                  className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[9px] font-mono uppercase rounded transition-colors cursor-pointer"
                >
                  Ventos Forte
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickPreset('Atenção: o tempo estimado de espera na triagem é de cerca de quarenta minutos.')}
                  className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[9px] font-mono uppercase rounded transition-colors cursor-pointer"
                >
                  Tempo Med.
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickPreset('Pedimos a gentileza de respeitarem o silêncio devido a cirurgias em andamento.')}
                  className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[9px] font-mono uppercase rounded transition-colors cursor-pointer"
                >
                  Sil. Cirurgia
                </button>
              </div>
            </div>

            {/* Trigger Custom Button */}
            <button
              onClick={handlePlayCustomAnnouncement}
              disabled={!customText.trim()}
              className="w-full py-3.5 bg-white text-black hover:bg-red-500 hover:text-white disabled:bg-white/5 disabled:text-slate-500 font-black uppercase tracking-widest text-[10px] rounded-full flex items-center justify-center gap-1.5 cursor-pointer shadow-xl transition-all transform active:scale-98"
              id="btn-play-custom-tts"
            >
              <Megaphone className="w-3.5 h-3.5" />
              TRANSMITIR VOZ DIRETA
            </button>
          </div>

          {/* Custom MP3 local uploader */}
          <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-6 flex flex-col space-y-5 relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500 rounded-full blur-3xl opacity-5 pointer-events-none"></div>
            <div>
              <div className="text-xs font-black uppercase tracking-[0.2em] text-red-500 flex items-center gap-2">
                <Upload className="w-4 h-4 text-red-500" />
                DASHBOARD_UPLOAD_MP3
              </div>
              <p className="text-[11px] text-slate-400 mt-1 uppercase tracking-wider font-mono">
                Adicionar e Transmitir arquivos .mp3
              </p>
            </div>

            {/* Drag & Drop Zone */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleFileDrop}
              onClick={() => document.getElementById('mp3-file-picker')?.click()}
              className={`border border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 ${
                dragActive 
                  ? 'border-red-500 bg-red-500/5' 
                  : uploadedBase64 
                    ? 'border-emerald-500/40 bg-emerald-500/5' 
                    : 'border-white/15 hover:border-white/35 bg-white/[0.01]'
              }`}
              id="drag-drop-zone"
            >
              <input 
                type="file" 
                id="mp3-file-picker" 
                accept=".mp3,audio/mpeg" 
                onChange={handleFileSelect} 
                className="hidden" 
              />
              
              {uploadedBase64 ? (
                <>
                  <CheckCircle className="w-8 h-8 text-emerald-500 animate-bounce" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white truncate max-w-[220px]" title={uploadedFileName}>
                      {uploadedFileName}
                    </p>
                    <p className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest">[ ARQUIVO CARREGADO ]</p>
                  </div>
                </>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-red-500 animate-pulse" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white uppercase tracking-wider">
                      Arraste .mp3 ou clique para selecionar
                    </p>
                    <p className="text-[9px] font-mono text-slate-500">
                      Armazenado localmente no Navegador
                    </p>
                  </div>
                </>
              )}
            </div>

            {uploadedBase64 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/[0.03] p-4 rounded-xl border border-white/10 space-y-4"
              >
                <span className="text-[9px] font-mono font-bold text-red-400 uppercase tracking-widest block">
                  [ CONFIGURAR COMUNICADO ]
                </span>

                {/* Title and Category */}
                <div className="space-y-3">
                  <div>
                    <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5 font-bold">Título do Comunicado</label>
                    <input 
                      type="text" 
                      value={newAudioTitle} 
                      onChange={(e) => setNewAudioTitle(e.target.value)} 
                      placeholder="Ex: Alerta de Incêndio ou Aviso Geral"
                      className="w-full text-xs bg-[#121212] text-white border border-white/10 px-3 py-2.5 rounded-lg outline-none focus:border-red-500 transition-all font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                    <div>
                      <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5 font-bold">Categoria</label>
                      <select
                        value={newAudioCategory}
                        onChange={(e) => setNewAudioCategory(e.target.value as any)}
                        className="w-full bg-[#121212] text-white border border-white/10 px-3 py-2 rounded-lg outline-none font-mono text-[11px] h-10 cursor-pointer"
                      >
                        <option value="geral">Geral</option>
                        <option value="alerta">Alerta</option>
                        <option value="urgencia">Urgência</option>
                        <option value="equipe">Equipe</option>
                        <option value="pacientes">Pacientes</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5 font-bold">Descrição Curta</label>
                      <input 
                        type="text" 
                        value={newAudioDesc} 
                        onChange={(e) => setNewAudioDesc(e.target.value)} 
                        placeholder="Ex: Mensagem de emergência"
                        className="w-full text-xs bg-[#121212] text-white border border-white/10 px-3 py-2.5 rounded-lg outline-none focus:border-red-500 transition-all font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5 font-bold">Texto Fallback (TTS)</label>
                    <textarea 
                      value={newAudioSpeech} 
                      onChange={(e) => setNewAudioSpeech(e.target.value)} 
                      placeholder="Texto que será lido se o reprodutor nativo falhar..."
                      rows={2}
                      className="w-full text-xs p-3 bg-[#121212] text-white border border-white/10 rounded-lg outline-none focus:border-red-500 transition-all font-mono"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setUploadedBase64('');
                      setUploadedFileName('');
                    }}
                    className="w-1/3 py-2.5 bg-transparent hover:bg-white/5 border border-white/10 text-white font-bold uppercase tracking-widest text-[9px] rounded-full cursor-pointer transition-colors"
                  >
                    CANCELAR
                  </button>
                  <button
                    onClick={handleSaveCustomAudio}
                    disabled={!newAudioTitle.trim()}
                    className="w-2/3 py-2.5 bg-red-500 hover:bg-red-650 disabled:bg-white/5 text-white disabled:text-slate-500 font-bold uppercase tracking-widest text-[9px] rounded-full cursor-pointer transition-colors"
                  >
                    SALVAR
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Quick history log summary */}
          <div className="bg-white/[0.02] border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-[10px] font-mono uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-red-500" />
              LAST_CALLS_LOG
            </h3>

            <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
              {localHistory.length === 0 ? (
                <div className="py-6 text-center text-slate-650 text-[10px] font-mono uppercase tracking-widest">
                  [LOGS_VAZIO]
                </div>
              ) : (
                localHistory.map((item) => (
                  <div key={item.id} className="p-3 bg-white/[0.02] rounded-lg border border-white/5 text-[11px] leading-relaxed font-mono">
                    <div className="flex items-center justify-between font-bold text-slate-300">
                      <span className="uppercase tracking-wider truncate">{item.title}</span>
                      <span className="text-[9px] text-red-400 font-mono">{item.time}</span>
                    </div>
                    <p className="text-slate-400 italic mt-1 line-clamp-1">"{item.text}"</p>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </main>

      {/* Footer System Credits */}
      <footer className="border-t border-white/10 bg-black/40 py-6 px-10 flex flex-col sm:flex-row justify-between items-center text-[10px] font-mono uppercase tracking-[0.2em] text-white/45 relative z-10 gap-2">
        <div className="flex items-center gap-1.5 text-center sm:text-left">
          <HelpCircle className="w-4 h-4 text-slate-600 flex-shrink-0" />
          <span>Para conexão perfeita, garanta cookies habilitados no navegador.</span>
        </div>
        <div className="mt-2 sm:mt-0 text-center">
          © 2026 HMMB // AVENUE AUDIO ENGINE // ERian Oliveira
        </div>
      </footer>
    </div>
  );
}
