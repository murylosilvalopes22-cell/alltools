import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import BackdropGlow from './components/BackdropGlow';
import BentoGrid from './components/BentoGrid';
import ThemeToggle from './components/ThemeToggle';
import FeedbackButton from './components/FeedbackButton';

import QRGenerator from './components/QRGenerator';

const lazyWithRetry = (importer) =>
  lazy(() =>
    importer().catch((error) => {
      try {
        const last = Number(sessionStorage.getItem('suporte_chunk_reload_at') || 0);
        if (!last || Date.now() - last > 15000) {
          sessionStorage.setItem('suporte_chunk_reload_at', String(Date.now()));
          window.location.reload();
          return new Promise(() => {});
        }
      } catch {
        // ignore storage errors
      }
      throw error;
    })
  );

// Lazy Loaded Modules
const ImageConverter = lazyWithRetry(() => import('./components/ImageConverter'));
const DownloadAnydesk = lazyWithRetry(() => import('./components/DownloadAnydesk'));
const StationConfig = lazyWithRetry(() => import('./components/StationConfig'));
const ServerSwap = lazyWithRetry(() => import('./components/ServerSwap'));
const DutySchedule = lazyWithRetry(() => import('./components/DutySchedule'));
const UpdateBoard = lazyWithRetry(() => import('./components/UpdateBoard'));
const UsefulLinks = lazyWithRetry(() => import('./components/UsefulLinks'));
const NcmConsult = lazyWithRetry(() => import('./components/NcmConsult'));
const TaskOrganizer = lazyWithRetry(() => import('./components/TaskOrganizer'));
const FeedbackBoard = lazyWithRetry(() => import('./components/FeedbackBoard'));
const TaskNotification = lazyWithRetry(() => import('./components/TaskNotification'));
const SupportNotification = lazyWithRetry(() => import('./components/SupportNotification'));
const DevAuthModal = lazyWithRetry(() => import('./components/DevAuthModal'));
const XmlToDanfe = lazyWithRetry(() => import('./components/XmlToDanfe'));
const AnalyticsDashboard = lazyWithRetry(() => import('./components/AnalyticsDashboard'));
const DossieFiscal = lazyWithRetry(() => import('./components/DossieFiscal'));
const RejeicoesNfe = lazyWithRetry(() => import('./components/RejeicoesNfe'));
const CaseStudies = lazyWithRetry(() => import('./components/CaseStudies'));
const InfoTributaria = lazyWithRetry(() => import('./components/InfoTributaria'));
const PlanilhaTributacao = lazyWithRetry(() => import('./components/PlanilhaTributacao'));
const VersoesSistemas = lazyWithRetry(() => import('./components/VersoesSistemas'));
const CalculadoraIbsCbs = lazyWithRetry(() => import('./components/CalculadoraIbsCbs'));
const CalculadoraSped = lazyWithRetry(() => import('./components/CalculadoraSped'));
const EditorEtiquetas = lazyWithRetry(() => import('./components/EditorEtiquetas'));
const LeitorXML = lazyWithRetry(() => import('./components/LeitorXML'));
const ConversorImagens = lazyWithRetry(() => import('./components/ConversorImagens'));
const GestorSysPDV = lazyWithRetry(() => import('./components/GestorSysPDV'));
const WelcomeModal = lazyWithRetry(() => import('./components/WelcomeModal'));
const Glossario = lazyWithRetry(() => import('./components/Glossario'));
const ControleVersoesClientes = lazyWithRetry(() => import('./components/ControleVersoesClientes'));
import DevMetricsOverlay from './components/DevMetricsOverlay';
import GlobalSearch from './components/GlobalSearch';
import DashboardSettings from './components/DashboardSettings';
import ThanosEasterEgg from './components/ThanosEasterEgg';
// import Bandeirinhas from './components/Bandeirinhas';
// import Fogueira from './components/Fogueira';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { LayoutDashboard, Save, RotateCcw, BarChart3, MessageSquarePlus, LogOut, Search, Star, X, Clock } from 'lucide-react';
import { AVAILABLE_TOOLS } from './data/toolsList';
import { usePreferences } from './contexts/PreferencesContext';
import { useAuth } from './contexts/AuthContext';
import AuthScreen from './components/AuthScreen';
import { db } from './firebase';
import { doc, deleteDoc, collection, addDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import './App.css';
import './components/TaskNotification.css';

class ToolErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erro ao carregar módulo'
    };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleHardReload = async () => {
    try {
      sessionStorage.removeItem('suporte_chunk_reload_at');
    } catch {
      // ignore
    }

    const tasks = [];
    if ('serviceWorker' in navigator) {
      tasks.push(
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.allSettled(regs.map((r) => r.unregister())))
      );
    }
    if ('caches' in window) {
      tasks.push(
        caches
          .keys()
          .then((keys) => Promise.allSettled(keys.map((k) => caches.delete(k))))
      );
    }

    await Promise.allSettled(tasks);
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100%',
            maxWidth: '480px',
            margin: '40px auto',
            padding: '28px',
            borderRadius: '20px',
            background: 'rgba(15, 23, 42, 0.78)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            backdropFilter: 'blur(16px)',
            textAlign: 'center',
            color: 'var(--text-primary)'
          }}
        >
          <h2 style={{ margin: '0 0 10px', fontSize: '1.25rem' }}>
            Não foi possível carregar esta ferramenta
          </h2>
          <p style={{ margin: '0 0 20px', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Isso costuma acontecer logo após uma atualização do portal. Recarregue para sincronizar a versão mais recente.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={this.handleHardReload}
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: 'none',
                background: 'var(--accent-color, #8b5cf6)',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Atualizar página
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('lastActiveView', 'dashboard');
                this.setState({ hasError: false, errorMessage: '' });
                this.props.onBack?.();
              }}
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                background: 'rgba(255, 255, 255, 0.06)',
                color: 'var(--text-primary)',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Voltar ao Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const AdvancedSuspenseFallback = ({ onBack }) => {
  const msRef = useRef(null);
  const barRef = useRef(null);
  const [showRecovery, setShowRecovery] = useState(false);

  useEffect(() => {
    const startTime = Date.now();
    let p = 0;
    let rAF;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      if (msRef.current) msRef.current.innerText = `${elapsed}ms`;
      
      p = p + (99 - p) * 0.01; // slower ease
      if (barRef.current) barRef.current.style.width = `${p}%`;
      
      rAF = requestAnimationFrame(animate);
    };

    rAF = requestAnimationFrame(animate);
    const recoveryTimer = setTimeout(() => setShowRecovery(true), 6000);

    return () => {
      cancelAnimationFrame(rAF);
      clearTimeout(recoveryTimer);
    };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', width: '100vw', position: 'fixed', top: 0, left: 0, zIndex: 9999, backgroundColor: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
      <div style={{ position: 'relative', width: '250px', height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden', marginBottom: '20px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.5)' }}>
        <div ref={barRef} style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '0%', background: '#fbbf24', boxShadow: '0 0 10px #fbbf24' }}></div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontFamily: '"JetBrains Mono", "Courier New", monospace', fontSize: '13px', color: '#94a3b8' }}>
        <div className="loading-spinner" style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.1)', borderTop: '2px solid #fbbf24', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <span>COMPILANDO E RENDERIZANDO... <span ref={msRef} style={{color: '#fbbf24', fontWeight: 'bold'}}>0ms</span></span>
      </div>
      {showRecovery && (
        <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(251, 191, 36, 0.45)',
              background: 'rgba(251, 191, 36, 0.14)',
              color: '#fbbf24',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Recarregar
          </button>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('lastActiveView', 'dashboard');
              onBack?.();
            }}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              background: 'rgba(255, 255, 255, 0.06)',
              color: '#cbd5e1',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Voltar ao Dashboard
          </button>
        </div>
      )}
    </div>
  );
};

const VIEW_TO_TOOL_ID = {
  dossie: 'dossie',
  ncmConsult: 'ncm',
  qr: 'qr',
  danfe: 'nfe',
  imgConv: 'imgConv',
  stationConfig: 'stationConfig',
  serverSwap: 'serverSwap',
  dutySchedule: 'dutySchedule',
  anydesk: 'anydesk',
  links: 'links',
  taskOrganizer: 'taskOrganizer',
  updateBoard: 'updateBoard',
  rejeicoes: 'rejeicoes',
  caseStudies: 'caseStudies',
  feedbackBoard: 'feedbackBoard',
  calculadoraIbsCbs: 'calculadora-ibscbs',
  calculadoraSped: 'calculadora-sped',
  infoTributaria: 'infoTributaria',
  planilhaTributacao: 'planilhaTributacao',
  versoesSistemas: 'versoesSistemas',
  editorEtiquetas: 'editorEtiquetas',
  leitorXmlFiscal: 'leitorXmlFiscal',
  conversorImgDoc: 'conversorImgDoc',
  gestorSysPdv: 'gestorSysPdv',
  glossario: 'glossario',
  controleVersoesClientes: 'controleVersoesClientes'
};

function App() {
  const { preferences } = usePreferences();
  const { currentUser, userData, logout } = useAuth();
  const isApprovedUser = Boolean(currentUser?.uid && userData?.status === 'aprovado');
  const [theme, setTheme] = useState('dark');
  const [activeView, setActiveView] = useState(() => localStorage.getItem('lastActiveView') || 'dashboard');
  const [activeCategory, setActiveCategory] = useState('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('suporte_favorite_tools') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [recentTools, setRecentTools] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('suporte_recent_tools') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const searchInputRef = useRef(null);
  const [isEditing, setIsEditing] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [isDevMode, setIsDevMode] = useState(() => localStorage.getItem('isDevMode') === 'true');
  const [showDevModal, setShowDevModal] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  useEffect(() => {
    if (!isApprovedUser) return;

    // Escuta app_content no Firebase
    const contentRef = doc(db, 'config', 'app_content');
    const unsubscribe = onSnapshot(contentRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const readVersion = localStorage.getItem('readChangelogVersion');
        if (data.changelogVersion && readVersion !== data.changelogVersion) {
          setShowWelcomeModal(true);
        }
      } else {
        // Se nao existir versao, abre se nunca tiver fechado antes (legado)
        const hidden = localStorage.getItem('hideWelcomeModal');
        if (!hidden) setShowWelcomeModal(true);
      }
    }, (err) => {
      console.warn('Erro ao ler app_content:', err);
    });
    return () => unsubscribe();
  }, [isApprovedUser]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-dev-mode', isDevMode);
  }, [theme, isDevMode]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Usando Ctrl + Alt + D pois navegadores bloqueiam Ctrl + Shift + D
      if (e.ctrlKey && e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        if (isDevMode) {
          setIsDevMode(false);
          setIsEditing(false);
          localStorage.removeItem('isDevMode');
        } else {
          setShowDevModal(true);
        }
        return;
      }

      if (activeView === 'dashboard') {
        const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
        const tagName = document.activeElement?.tagName;
        const isTyping = tagName === 'INPUT' || tagName === 'TEXTAREA' || document.activeElement?.isContentEditable;
        const isSlash = e.key === '/' && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey;

        if (isCtrlK || isSlash) {
          e.preventDefault();
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDevMode, activeView]);

  useEffect(() => {
    if (!isApprovedUser || !currentUser?.uid) return;

    const prefRef = doc(db, 'user_preferences', currentUser.uid);
    const unsubscribe = onSnapshot(prefRef, (docSnap) => {
      if (!docSnap.exists()) return;
      const prefsData = docSnap.data();

      if (Array.isArray(prefsData.favoriteTools)) {
        setFavorites(prefsData.favoriteTools);
        localStorage.setItem('suporte_favorite_tools', JSON.stringify(prefsData.favoriteTools));
      }

      if (Array.isArray(prefsData.recentTools)) {
        setRecentTools(prefsData.recentTools);
        localStorage.setItem('suporte_recent_tools', JSON.stringify(prefsData.recentTools));
      }
    }, (err) => {
      console.warn('Erro ao ler user_preferences:', err);
    });

    return () => unsubscribe();
  }, [isApprovedUser, currentUser?.uid]);

  const toggleFavorite = (toolId) => {
    setFavorites((prev) => {
      const next = prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [...prev, toolId];
      localStorage.setItem('suporte_favorite_tools', JSON.stringify(next));
      if (isApprovedUser && currentUser?.uid) {
        setDoc(doc(db, 'user_preferences', currentUser.uid), { favoriteTools: next }, { merge: true }).catch(() => {});
      }
      return next;
    });
  };

  const handleDevSuccess = () => {
    setIsDevMode(true);
    localStorage.setItem('isDevMode', 'true');
    setShowDevModal(false);
  };

  const currentViewRef = useRef(null);

  // Active users presence tracking
  useEffect(() => {
    if (!isApprovedUser) return;

    const sessionId = Math.random().toString(36).substring(2, 15);
    const userRef = doc(db, 'active_users', sessionId);

    const pingPresence = async () => {
      try {
        await setDoc(userRef, { lastPing: new Date().getTime() }, { merge: true });
      } catch (e) {
        console.error("Erro ping presence", e);
      }
    };

    pingPresence();
    const interval = setInterval(pingPresence, 60000); // 1 minuto

    const handleUnload = () => {
      deleteDoc(userRef).catch(() => {});
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
      deleteDoc(userRef).catch(() => {});
    };
  }, [isApprovedUser]);

  // Reset scroll position and track view duration
  useEffect(() => {
    window.scrollTo(0, 0);
    localStorage.setItem('lastActiveView', activeView);

    const toolId = VIEW_TO_TOOL_ID[activeView];
    if (toolId) {
      setRecentTools((prev) => {
        if (prev[0] === toolId) return prev;
        const next = [toolId, ...prev.filter((id) => id !== toolId)].slice(0, 4);
        localStorage.setItem('suporte_recent_tools', JSON.stringify(next));
        if (isApprovedUser && currentUser?.uid) {
          setDoc(doc(db, 'user_preferences', currentUser.uid), { recentTools: next }, { merge: true }).catch(() => {});
        }
        return next;
      });
    }

    if (!isApprovedUser) return;
    
    const trackView = async () => {
      // Se tivermos uma view aberta anterior, vamos atualizar a duration dela
      if (currentViewRef.current) {
        const { id, startTime } = currentViewRef.current;
        const duration = Math.round((new Date().getTime() - startTime) / 1000); // em segundos
        try {
          await updateDoc(doc(db, 'analytics_views', id), { duration });
        } catch(e) {}
        currentViewRef.current = null;
      }

      // Rastreamento da nova view
      if (activeView !== 'dashboard' && activeView !== 'analytics') {
        try {
          const docRef = await addDoc(collection(db, 'analytics_views'), {
            view: activeView,
            timestamp: new Date().getTime(),
            duration: 0
          });
          currentViewRef.current = { id: docRef.id, startTime: new Date().getTime() };
        } catch (err) {
          console.error("Erro ao registrar analytics:", err);
        }
      }
    };
    
    trackView();
  }, [activeView, isApprovedUser, currentUser?.uid]);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const handleToolAction = (actionKey) => {
    const actionMap = {
      'onOpenQR': () => setActiveView('qr'),
      'onOpenImgConv': () => setActiveView('imgConv'),
      'onOpenAnydesk': () => setActiveView('anydesk'),
      'onOpenLinks': () => setActiveView('links'),
      'onOpenStationConfig': () => setActiveView('stationConfig'),
      'onOpenServerSwap': () => setActiveView('serverSwap'),
      'onOpenDutySchedule': () => setActiveView('dutySchedule'),
      'onOpenUpdateBoard': () => setActiveView('updateBoard'),
      'onOpenNcmConsult': () => setActiveView('ncmConsult'),
      'onOpenTaskOrganizer': () => setActiveView('taskOrganizer'),
      'onOpenFeedbackBoard': () => setActiveView('feedbackBoard'),
      'onOpenNfe': () => setActiveView('danfe'),
      'onOpenDossie': () => setActiveView('dossie'),
      'onOpenRejeicoes': () => setActiveView('rejeicoes'),
      'onOpenCaseStudies': () => setActiveView('caseStudies'),
      'onOpenInfoTributaria': () => setActiveView('infoTributaria'),
      'onOpenPlanilhaTributacao': () => setActiveView('planilhaTributacao'),
      'onOpenVersoesSistemas': () => setActiveView('versoesSistemas'),
      'onOpenCalculadoraIbsCbs': () => setActiveView('calculadoraIbsCbs'),
      'onOpenCalculadoraSped': () => setActiveView('calculadoraSped'),
      'onOpenEditorEtiquetas': () => setActiveView('editorEtiquetas'),
      'onOpenLeitorXmlFiscal': () => setActiveView('leitorXmlFiscal'),
      'onOpenConversorImgDoc': () => setActiveView('conversorImgDoc'),
      'onOpenGestorSysPdv': () => setActiveView('gestorSysPdv'),
      'onOpenGlossario': () => setActiveView('glossario'),
      'onOpenControleVersoesClientes': () => setActiveView('controleVersoesClientes')
    };

    if (actionMap[actionKey]) {
      actionMap[actionKey]();
    }
  };

  const toggleEditMode = () => setIsEditing(!isEditing);

  const resetLayout = async () => {
    if(window.confirm('Tem certeza que deseja voltar ao layout original para TODOS os usuários?')) {
      localStorage.removeItem('suporte_dashboard_layout');
      try {
        await deleteDoc(doc(db, 'config', 'dashboard_layout'));
      } catch (err) {
        console.error("Erro ao resetar layout no Firebase", err);
      }
      setResetTrigger(prev => prev + 1);
    }
  };

  if (!currentUser || userData?.status !== 'aprovado') {
    return (
      <MotionConfig reducedMotion={preferences.animationsEnabled ? "never" : "always"}>
        <div className={`spatial-wrapper ${theme} ${!preferences.animationsEnabled ? 'no-animations' : ''}`} data-theme={theme} data-dev-mode={isDevMode}>
          <div className="top-actions no-print">
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
          <AuthScreen />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={preferences.animationsEnabled ? "never" : "always"}>
      <div className={`spatial-wrapper ${theme} ${!preferences.animationsEnabled ? 'no-animations' : ''}`} data-theme={theme} data-dev-mode={isDevMode}>
        {/* {preferences.showFestaJunina && activeView === 'dashboard' && (
          <>
            <Bandeirinhas />
            <Fogueira />
          </>
        )} */}
        {activeView === 'dashboard' && <DashboardSettings />}
        <div className="top-actions no-print">
          <AnimatePresence>
          {isDevMode && isEditing && (
            <motion.button 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="edit-layout-btn glass-panel" 
              onClick={resetLayout}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444', color: '#ef4444' }}
            >
              <RotateCcw size={20} className="icon-feedback" style={{ color: '#ef4444' }}/> <span className="feedback-text">Restaurar</span>
            </motion.button>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isDevMode && (
            <motion.button 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="edit-layout-btn glass-panel" 
              style={{ '--hover-color': 'rgba(59, 130, 246, 0.4)', '--hover-shadow': 'rgba(59, 130, 246, 0.2)' }}
              onClick={() => setShowWelcomeModal(true)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <MessageSquarePlus size={20} className="icon-feedback" style={{ color: '#3b82f6' }}/> <span className="feedback-text">Boas Vindas</span>
            </motion.button>
          )}
        </AnimatePresence>
        
        <AnimatePresence>
          {isDevMode && (
            <motion.button 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="edit-layout-btn glass-panel" 
              style={{ '--hover-color': 'rgba(245, 158, 11, 0.4)', '--hover-shadow': 'rgba(245, 158, 11, 0.2)' }}
              onClick={() => setActiveView('analytics')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <BarChart3 size={20} className="icon-feedback" style={{ color: '#f59e0b' }}/> <span className="feedback-text">Analytics</span>
            </motion.button>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isDevMode && (
            <motion.button 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className={`edit-layout-btn glass-panel ${isEditing ? 'active' : ''}`} 
              style={{ '--hover-color': isEditing ? 'rgba(16, 185, 129, 0.4)' : 'rgba(168, 85, 247, 0.4)', '--hover-shadow': isEditing ? 'rgba(16, 185, 129, 0.2)' : 'rgba(168, 85, 247, 0.2)' }}
              onClick={toggleEditMode}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {isEditing ? (
                <><Save size={20} className="icon-feedback" style={{ color: '#10b981' }}/> <span className="feedback-text">Salvar</span></>
              ) : (
                <><LayoutDashboard size={20} className="icon-feedback" style={{ color: '#a855f7' }}/> <span className="feedback-text">Editar Layout</span></>
              )}
            </motion.button>
          )}
        </AnimatePresence>


          {preferences.showFeedbackButton && <FeedbackButton theme={theme} />}
          <button className="edit-layout-btn glass-panel" onClick={logout} style={{ marginLeft: '10px', '--hover-color': 'rgba(239, 68, 68, 0.4)', '--hover-shadow': 'rgba(239, 68, 68, 0.2)' }} title="Sair da Conta">
            <LogOut size={20} className="icon-feedback" style={{ color: '#ef4444' }}/>
          </button>
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
        </div>
      <div className="no-print">
        <BackdropGlow />
        
        <div style={{ position: 'absolute', top: '20px', left: '20px', zIndex: 1000, display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
          {!isDevMode && preferences.showNotifications && (
            <Suspense fallback={null}>
              <TaskNotification />
            </Suspense>
          )}
          
          <AnimatePresence>
            {isDevMode && preferences.showNotifications && (
              <Suspense fallback={null}>
                <SupportNotification />
              </Suspense>
            )}
          </AnimatePresence>

          <motion.button 
            className="task-notification-btn"
            onClick={() => setShowWelcomeModal(true)}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            style={{ width: 'fit-content', '--hover-color': 'rgba(59, 130, 246, 0.4)' }}
          >
            <MessageSquarePlus size={20} className="icon-feedback" style={{ color: '#3b82f6' }} />
            <span className="feedback-text" style={{ display: 'inline-block' }}>Novidades</span>
          </motion.button>

          <AnimatePresence>
            {activeView !== 'dashboard' && (
              <motion.button 
                key="global-back-btn"
                className="task-notification-btn"
                onClick={() => setActiveView('dashboard')}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                style={{ width: 'fit-content', '--hover-color': 'rgba(239, 68, 68, 0.4)' }}
                title="Voltar ao Dashboard principal"
              >
                <LayoutDashboard size={20} style={{ color: '#ef4444' }} />
                <span className="feedback-text" style={{ display: 'inline-block' }}>Dashboard</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {isDevMode && activeView !== 'dashboard' && <DevMetricsOverlay />}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showDevModal && (
          <Suspense fallback={null}>
            <DevAuthModal 
              onClose={() => setShowDevModal(false)}
              onSuccess={handleDevSuccess}
            />
          </Suspense>
        )}
      </AnimatePresence>
      
      <AnimatePresence>
        {showWelcomeModal && (
          <Suspense fallback={null}>
            <WelcomeModal 
              isOpen={showWelcomeModal} 
              onClose={() => setShowWelcomeModal(false)}
              isDevMode={isDevMode}
            />
          </Suspense>
        )}
      </AnimatePresence>
      
      <ToolErrorBoundary resetKey={activeView} onBack={() => setActiveView('dashboard')}>
        {activeView === 'dashboard' ? (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{ width: '100%', maxWidth: '1200px' }}
            >
              <div className="dashboard-main-container">
                {/* Advanced Filter Bar */}
                <div className="dashboard-toolbar">
                  <div className="category-filter-group">
                    {['Todas', 'Favoritos', 'Fiscal', 'Infra', 'Gestão', 'Utilitários'].map(cat => {
                      const count =
                        cat === 'Todas'
                          ? AVAILABLE_TOOLS.length
                          : cat === 'Favoritos'
                            ? favorites.length
                            : AVAILABLE_TOOLS.filter(t => t.category === cat).length;

                      return (
                        <button
                          key={cat}
                          type="button"
                          className={`category-filter-btn ${activeCategory === cat ? 'active' : ''}`}
                          onClick={() => setActiveCategory(cat)}
                        >
                          {cat === 'Favoritos' && (
                            <Star size={14} fill={activeCategory === 'Favoritos' || favorites.length > 0 ? '#f59e0b' : 'none'} style={{ color: '#f59e0b' }} />
                          )}
                          <span>{cat}</span>
                          <span className="category-count-badge">{count}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="dashboard-search-box" onClick={() => searchInputRef.current?.focus()}>
                    <Search size={17} className="dashboard-search-icon" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Buscar ferramentas..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setSearchQuery('');
                          searchInputRef.current?.blur();
                        }
                      }}
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        className="search-clear-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSearchQuery('');
                          searchInputRef.current?.focus();
                        }}
                        title="Limpar busca"
                        aria-label="Limpar busca"
                      >
                        <X size={15} />
                      </button>
                    ) : (
                      <kbd className="search-shortcut-kbd" title="Pressione Ctrl + K para buscar">Ctrl K</kbd>
                    )}
                  </div>
                </div>

                {recentTools.length > 0 && !searchQuery && activeCategory === 'Todas' && (
                  <div className="recent-tools-bar">
                    <span className="recent-tools-label">
                      <Clock size={13} /> Recentes:
                    </span>
                    <div className="recent-tools-list">
                      {recentTools
                        .map((id) => AVAILABLE_TOOLS.find((t) => t.id === id))
                        .filter(Boolean)
                        .map((tool) => (
                          <button
                            key={tool.id}
                            type="button"
                            className="recent-tool-chip"
                            onClick={() => handleToolAction(tool.actionKey)}
                            title={tool.desc}
                          >
                            {tool.title}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                <BentoGrid 
                  isEditing={isEditing}
                  isDevMode={isDevMode}
                  activeCategory={activeCategory}
                  searchQuery={searchQuery}
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                  onClearFilters={() => {
                    setActiveCategory('Todas');
                    setSearchQuery('');
                  }}
                resetTrigger={resetTrigger}
                onOpenQR={() => setActiveView('qr')} 
                onOpenImgConv={() => setActiveView('imgConv')}
                onOpenAnydesk={() => setActiveView('anydesk')}
                onOpenLinks={() => setActiveView('links')}
                onOpenStationConfig={() => setActiveView('stationConfig')}
                onOpenServerSwap={() => setActiveView('serverSwap')}
                onOpenDutySchedule={() => setActiveView('dutySchedule')}
                onOpenUpdateBoard={() => setActiveView('updateBoard')}
                onOpenNcmConsult={() => setActiveView('ncmConsult')}
                onOpenTaskOrganizer={() => setActiveView('taskOrganizer')}
                onOpenFeedbackBoard={() => setActiveView('feedbackBoard')}
                onOpenNfe={() => setActiveView('danfe')}
                onOpenDossie={() => setActiveView('dossie')}
                onOpenRejeicoes={() => setActiveView('rejeicoes')}
                onOpenCaseStudies={() => setActiveView('caseStudies')}
                onOpenInfoTributaria={() => setActiveView('infoTributaria')}
                onOpenPlanilhaTributacao={() => setActiveView('planilhaTributacao')}
                onOpenVersoesSistemas={() => setActiveView('versoesSistemas')}
                onOpenCalculadoraIbsCbs={() => setActiveView('calculadoraIbsCbs')}
                onOpenCalculadoraSped={() => setActiveView('calculadoraSped')}
                onOpenEditorEtiquetas={() => setActiveView('editorEtiquetas')}
                onOpenLeitorXmlFiscal={() => setActiveView('leitorXmlFiscal')}
                onOpenConversorImgDoc={() => setActiveView('conversorImgDoc')}
                onOpenGestorSysPdv={() => setActiveView('gestorSysPdv')}
                onOpenGlossario={() => setActiveView('glossario')}
                onOpenControleVersoesClientes={() => setActiveView('controleVersoesClientes')}
              />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
            >
              <Suspense fallback={<AdvancedSuspenseFallback onBack={() => setActiveView('dashboard')} />}>
                {activeView === 'qr' ? (
                  <QRGenerator key="qr" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'imgConv' ? (
                  <ImageConverter key="imgConv" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'anydesk' ? (
                  <DownloadAnydesk key="anydesk" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'links' ? (
                  <UsefulLinks key="links" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'stationConfig' ? (
                  <StationConfig key="stationConfig" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'serverSwap' ? (
                  <ServerSwap key="serverSwap" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'dutySchedule' ? (
                  <DutySchedule key="dutySchedule" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'updateBoard' ? (
                  <UpdateBoard key="updateBoard" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'ncmConsult' ? (
                  <NcmConsult key="ncmConsult" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'taskOrganizer' ? (
                  <TaskOrganizer key="taskOrganizer" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'feedbackBoard' ? (
                  <FeedbackBoard key="feedbackBoard" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'danfe' ? (
                  <XmlToDanfe key="danfe" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'analytics' ? (
                  <AnalyticsDashboard key="analytics" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'dossie' ? (
                  <DossieFiscal key="dossie" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'rejeicoes' ? (
                  <RejeicoesNfe key="rejeicoes" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'caseStudies' ? (
                  <CaseStudies key="caseStudies" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'infoTributaria' ? (
                  <InfoTributaria key="infoTributaria" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'planilhaTributacao' ? (
                  <PlanilhaTributacao key="planilhaTributacao" onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'versoesSistemas' ? (
                  <VersoesSistemas key="versoesSistemas" onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'calculadoraIbsCbs' ? (
                  <CalculadoraIbsCbs key="calculadoraIbsCbs" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'calculadoraSped' ? (
                  <CalculadoraSped key="calculadoraSped" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'editorEtiquetas' ? (
                  <EditorEtiquetas key="editorEtiquetas" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'leitorXmlFiscal' ? (
                  <LeitorXML key="leitorXmlFiscal" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'conversorImgDoc' ? (
                  <ConversorImagens key="conversorImgDoc" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'gestorSysPdv' ? (
                  <GestorSysPDV key="gestorSysPdv" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'glossario' ? (
                  <Glossario key="glossario" theme={theme} onBack={() => setActiveView('dashboard')} />
                ) : activeView === 'controleVersoesClientes' ? (
                  <ControleVersoesClientes key="controleVersoesClientes" onBack={() => setActiveView('dashboard')} />
                ) : null}
              </Suspense>
            </motion.div>
          )}
      </ToolErrorBoundary>
      
      <ThanosEasterEgg />
    </div>
    </MotionConfig>
  );
}

export default App;
