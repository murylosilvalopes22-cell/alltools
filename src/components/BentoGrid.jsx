import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  DatabaseZap, 
  BrainCircuit, 
  QrCode, 
  Images, 
  Download, 
  Info, 
  Star,
  ArrowUpRight,
  MonitorCog,
  ServerCog,
  CalendarClock,
  ClipboardList,
  ListTodo,
  MessageSquarePlus,
  GripHorizontal,
  X,
  Plus,
  FileCode2,
  BookOpen,
  Lightbulb,
  FileSpreadsheet,
  Server,
  Calculator,
  Printer,
  MonitorPlay,
  FileEdit,
  BookA,
  FileCheck2,
  ListFilter,
  Users,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Layers,
  RefreshCw,
  Search
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { db } from '../firebase';
import { doc, setDoc, onSnapshot } from 'firebase/firestore';
import { usePreferences } from '../contexts/PreferencesContext';

import './BentoGrid.css';
import './BentoAnimations.css';

const ICONS = {
  FileText, BrainCircuit, QrCode, Images, MonitorCog, ServerCog, CalendarClock, Download, DatabaseZap, ListTodo, ClipboardList, MessageSquarePlus, FileCode2, BookOpen, Lightbulb, FileSpreadsheet, Server, Calculator, Printer, MonitorPlay, FileEdit, BookA, FileCheck2, ListFilter, Users, ShieldAlert, CheckCircle2, AlertTriangle, Layers, RefreshCw
};

const CATEGORY_ACCENTS = {
  'Fiscal': { bg: 'rgba(56, 189, 248, 0.08)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.18)' },
  'Infra': { bg: 'rgba(16, 185, 129, 0.08)', color: '#10b981', border: 'rgba(16, 185, 129, 0.18)' },
  'Gestão': { bg: 'rgba(245, 158, 11, 0.08)', color: '#f59e0b', border: 'rgba(245, 158, 11, 0.18)' },
  'Utilitários': { bg: 'rgba(167, 139, 250, 0.08)', color: '#a78bfa', border: 'rgba(167, 139, 250, 0.18)' }
};

import { AVAILABLE_TOOLS } from '../data/toolsList';
import ContentEditorModal from './ContentEditorModal';

const buildLayoutFromSaved = (parsed) => {
  const savedIds = Array.isArray(parsed?.items) ? parsed.items : [];
  const savedHiddenIds = Array.isArray(parsed?.hiddenItems) ? parsed.hiddenItems : [];

  const restoredItems = savedIds.map(id => AVAILABLE_TOOLS.find(t => t.id === id)).filter(Boolean);
  const restoredHidden = savedHiddenIds.map(id => AVAILABLE_TOOLS.find(t => t.id === id)).filter(Boolean);

  const allSavedIds = new Set([...savedIds, ...savedHiddenIds]);
  const newTools = AVAILABLE_TOOLS.filter(t => !allSavedIds.has(t.id));

  return {
    items: [...restoredItems, ...newTools],
    hiddenItems: restoredHidden
  };
};

const readInitialLayout = () => {
  try {
    const raw = localStorage.getItem('suporte_dashboard_layout_cache');
    if (raw) {
      return buildLayoutFromSaved(JSON.parse(raw));
    }
  } catch {
    // ignore storage errors
  }
  return { items: [...AVAILABLE_TOOLS], hiddenItems: [] };
};

const BentoCard = ({ children, className, link, onClick, isEditing, onRemove, listeners, attributes, setNodeRef, isDragging }) => {
  const Wrapper = link && !isEditing ? motion.a : motion.div;

  function handleMouseMove(e) {
    if (isEditing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mouse-x", `${x}px`);
    e.currentTarget.style.setProperty("--mouse-y", `${y}px`);
  }
  
  return (
    <Wrapper 
      ref={setNodeRef}
      href={link && !isEditing ? link : undefined}
      onClick={!isEditing ? onClick : undefined}
      className={`glass-panel bento-card ${className} ${isEditing ? 'is-editing' : ''}`}
      onMouseMove={handleMouseMove}
      initial={false}
      style={{ 
        cursor: (!isEditing && (link || onClick)) ? 'pointer' : (isEditing ? 'default' : 'default'),
        height: '100%',
        width: '100%',
        boxShadow: isDragging ? '0px 20px 40px rgba(0,0,0,0.5)' : undefined
      }}
      whileHover={!isEditing ? { scale: 1.01, y: -2, zIndex: 10 } : {}}
      whileTap={(!isEditing && (link || onClick)) ? { scale: 0.98 } : {}}
    >
      {isEditing && (
        <div className="edit-overlay">
           <button className="remove-btn" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onRemove(); }}><X size={16}/></button>
           <div className="drag-handle" {...attributes} {...listeners}><GripHorizontal size={24}/></div>
        </div>
      )}
      <div className="card-glare" />
      {children}
    </Wrapper>
  );
};

const SortableBentoItem = ({ item, isEditing, onRemove, renderToolInner, isLarge, isAnyDragging }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: item.id });

  // During drag, the original item goes invisible while DragOverlay takes over visually
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 1,
    opacity: isDragging ? 0 : 1, 
    position: 'relative',
    height: '100%'
  };

  const dynamicClass = isLarge ? 'bento-col-2' : '';

  return (
    <motion.div
      layout={!isAnyDragging}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.3 }}
      className={dynamicClass}
    >
      <div ref={setNodeRef} style={style}>
        <BentoCard 
          className="bento-tool active-tool" 
          link={item.type === 'link' ? item.url : undefined}
          onClick={item.onClick}
          isEditing={isEditing}
          onRemove={onRemove}
          attributes={attributes}
          listeners={listeners}
          isDragging={isDragging}
        >
          {renderToolInner(item, isLarge)}
        </BentoCard>
      </div>
    </motion.div>
  );
};

const BentoGrid = (props) => {
  const { isEditing, resetTrigger, activeCategory = 'Todas', searchQuery = '', favorites = [], onToggleFavorite, onClearFilters } = props;
  const [items, setItems] = useState(() => readInitialLayout().items);
  const [hiddenItems, setHiddenItems] = useState(() => readInitialLayout().hiddenItems);
  const [activeId, setActiveId] = useState(null);
  const [appContent, setAppContent] = useState(null);
  const [showHeroEditor, setShowHeroEditor] = useState(false);
  const { preferences } = usePreferences();
  
  // A prop isDevMode comes from App.jsx, but BentoGrid only receives isEditing and resetTrigger as explicit props? 
  // Wait, let's check what props BentoGrid gets. Wait, I will just accept it as a prop.
  const isDevMode = props.isDevMode || false;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Reference to avoid updating state from firebase while the user is actively dragging or editing
  const isEditingRef = useRef(isEditing);
  useEffect(() => {
    isEditingRef.current = isEditing;
  }, [isEditing]);

  useEffect(() => {
    const layoutRef = doc(db, 'config', 'dashboard_layout');
    
    const unsubscribe = onSnapshot(layoutRef, (docSnap) => {
      // Do not override local layout if currently editing to avoid jumping cards
      if (isEditingRef.current) return;
      
      if (docSnap.exists()) {
        try {
          const parsed = docSnap.data();
          const savedIds = parsed.items || [];
          const savedHiddenIds = parsed.hiddenItems || [];
          const layout = buildLayoutFromSaved(parsed);

          setItems(layout.items);
          setHiddenItems(layout.hiddenItems);
          try {
            localStorage.setItem('suporte_dashboard_layout_cache', JSON.stringify({
              items: savedIds,
              hiddenItems: savedHiddenIds
            }));
          } catch {
            // ignore storage errors
          }
        } catch (e) {
          setItems([...AVAILABLE_TOOLS]);
          setHiddenItems([]);
        }
      } else {
        setItems([...AVAILABLE_TOOLS]);
        setHiddenItems([]);
      }
    }, (error) => {
      console.error("Erro no Firebase (Layout):", error);
      // Fallback para ferramentas padrão em caso de falha (ex: regras de teste expiradas)
      if (isEditingRef.current) return;
      setItems([...AVAILABLE_TOOLS]);
      setHiddenItems([]);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const contentRef = doc(db, 'config', 'app_content');
    const unsubscribe = onSnapshot(contentRef, (docSnap) => {
      if (docSnap.exists()) {
        setAppContent(docSnap.data());
      } else {
        // Fallback default
        setAppContent({
          buildVersion: 'Build 23/05/2026',
          heroDesc: 'Melhorias Gerais: Melhorado o layout do <strong>Dossiê Fiscal</strong> e adicionado a pesquisa de <strong>Rejeições NF-e</strong> com artigos da TecnoSpeed. O Leitor agora também suporta <strong>NFC-e (Modelo 65)</strong>. Lançado o <strong>Banco de Ideias</strong> para sugerir melhorias de módulos!',
          heroHighlight: 'O sistema agora salva automaticamente qual ferramenta você estava usando (Persistência de Abas). Se você fechar a página ou atualizar, ele voltará exatamente de onde parou!',
          welcomeChangelogTitle: 'Changelog (23/05 - 27/05)',
          welcomeChangelogItems: '<li><strong>Novo Botão de Pesquisa:</strong> Encontre as ferramentas rapidamente através da nova lupa de pesquisa no topo.</li>\n<li><strong>Configurações Globais:</strong> Novo botão de engrenagem no topo do site, onde dá para remover animações, ocultar o Update Notes (Hero Banner) e desativar notificações.</li>\n<li><strong>Gestor E SysPDV (NOVA):</strong> Ferramenta para gerenciar a instalação e configuração de PDVs em ambiente pós-formatação.</li>\n<li><strong>Leitor XML (NOVA):</strong> Lê e consolida automaticamente XMLs de notas fiscais, separando por CFOP e Alíquotas para fácil auditoria.</li>\n<li><strong>Conversor Imagens (NOVA):</strong> Transforme fotos de comprovantes em PDF ou documentos do Word rapidamente.</li>\n<li><strong>Editor de Etiquetas (NOVA):</strong> Crie etiquetas com visual estilo FastReport, facilitando a formatação e impressão para balanças e produtos.</li>'
        });
      }
    }, (error) => {
      console.error("Erro no Firebase (Conteúdo):", error);
      // Fallback em caso de erro no Firebase
      setAppContent({
        buildVersion: 'Modo Offline / Fallback',
        heroDesc: 'O banco de dados (Firebase) está inacessível no momento. É muito provável que as <strong>Regras de Segurança de Teste do Firebase tenham expirado</strong> (elas duram 30 dias). Vá no console do Firebase > Firestore Database > Rules e altere a data limite ou mude para true temporariamente.',
        heroHighlight: 'As ferramentas abaixo foram carregadas usando as configurações padrão.',
        welcomeChangelogTitle: 'Erro de Conexão',
        welcomeChangelogItems: '<li>Verifique as regras do Firebase Firestore.</li>'
      });
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (resetTrigger > 0) {
      setItems([...AVAILABLE_TOOLS]);
      setHiddenItems([]);
    }
  }, [resetTrigger]);

  const saveLayout = async (currentItems, currentHidden) => {
    const payload = {
      items: currentItems.map(i => i.id),
      hiddenItems: currentHidden.map(i => i.id)
    };
    try {
      localStorage.setItem('suporte_dashboard_layout_cache', JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    try {
      const layoutRef = doc(db, 'config', 'dashboard_layout');
      await setDoc(layoutRef, payload);
    } catch (err) {
      console.error("Erro ao salvar layout no Firebase:", err);
    }
  };

  const handleSaveHeroContent = async (formData) => {
    try {
      const contentRef = doc(db, 'config', 'app_content');
      await setDoc(contentRef, formData, { merge: true });
      setShowHeroEditor(false);
    } catch (err) {
      console.error("Erro ao salvar conteúdo:", err);
    }
  };

  const prevIsEditing = useRef(isEditing);
  useEffect(() => {
    if (prevIsEditing.current === true && isEditing === false) {
      saveLayout(items, hiddenItems);
    }
    prevIsEditing.current = isEditing;
  }, [isEditing, items, hiddenItems]);

  const removeItem = (itemToRemove) => {
    const newItems = items.filter(i => i.id !== itemToRemove.id);
    const newHidden = [...hiddenItems, itemToRemove];
    setItems(newItems);
    setHiddenItems(newHidden);
  };

  const restoreItem = (itemToRestore) => {
    const newHidden = hiddenItems.filter(i => i.id !== itemToRestore.id);
    const newItems = [...items, itemToRestore];
    setItems(newItems);
    setHiddenItems(newHidden);
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    setActiveId(null);
    const { active, over } = event;
    
    if (active.id !== over?.id && over) {
      setItems((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const renderToolInner = (item, isLarge) => {
    const IconComponent = ICONS[item?.icon] || FileText;
    const itemProps = {
       ...item,
       onClick: item.type === 'action' || item.type === 'action_custom' ? props[item.actionKey] : undefined
    };
    item.onClick = itemProps.onClick;

    const catAccent = CATEGORY_ACCENTS[item.category] || {
      bg: 'rgba(148, 163, 184, 0.08)',
      color: '#94a3b8',
      border: 'rgba(148, 163, 184, 0.2)'
    };
    const isFav = favorites.includes(item.id);

    const renderCardMeta = (extraStyle = {}) => (
      <div className="card-top-meta" style={extraStyle}>
        {item.status ? (
          <div
            className="status-badge is-wip"
            style={{
              color: item.statusColor || undefined,
              borderColor: item.statusColor ? `${item.statusColor}50` : undefined,
              background: item.statusColor ? `${item.statusColor}15` : undefined
            }}
          >
            {item.status}
          </div>
        ) : (
          <span
            className="category-tag-pill"
            style={{
              color: catAccent.color,
              background: catAccent.bg,
              borderColor: catAccent.border
            }}
          >
            <span className="category-dot" style={{ backgroundColor: catAccent.color }} />
            {item.category}
          </span>
        )}
        {!isEditing && (
          <>
            <button
              type="button"
              className={`fav-star-btn ${isFav ? 'is-fav' : ''}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFavorite?.(item.id);
              }}
              title={isFav ? 'Remover dos favoritos' : 'Fixar nos favoritos'}
              aria-label={isFav ? `Remover ${item.title} dos favoritos` : `Fixar ${item.title} nos favoritos`}
            >
              <Star size={14} fill={isFav ? '#f59e0b' : 'none'} />
            </button>
            <ArrowUpRight size={15} className="card-open-arrow" aria-hidden="true" />
          </>
        )}
      </div>
    );

    if (isLarge) {
      return (
        <>
          <div className="tool-inner flex-row" style={{ translateZ: item.innerZ }}>
            <div className="download-info">
              {renderCardMeta({ marginBottom: '14px' })}
              <h2>{item.title}</h2>
              <p>{item.desc}</p>
            </div>
            <div className="large-icon"><IconComponent size={64} strokeWidth={1.5} /></div>
          </div>
          {item.isDownload && <div className="abstract-glow cyan-glow" />}
        </>
      );
    }

    return (
      <div className="tool-inner" style={{ translateZ: item.innerZ }}>
        <div className="tool-header">
          <div
            className="icon-box"
            style={{
              background: item.iconBg || catAccent.bg,
              color: item.iconColor || catAccent.color,
              borderColor: item.iconBg ? 'transparent' : catAccent.border
            }}
          >
            <IconComponent size={24} className={`small-icon anim-svg-${item.icon.toLowerCase()}`} />
          </div>
          {renderCardMeta()}
        </div>
        <div className="tool-body">
          <h2>{item.title}</h2>
          <p>{item.desc}</p>
        </div>
      </div>
    );
  };

  // The specific indices that are visually large in the grid
  const isLargeIndex = (index) => index === 0 || index === 7 || index === 8;

  const fuzzyMatch = (str, q) => {
    let i = 0, j = 0;
    while (i < str.length && j < q.length) {
      if (str[i] === q[j]) j++;
      i++;
    }
    return j === q.length;
  };

  const normalize = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const filteredItems = items
    .filter(item => {
      const matchCategory =
        activeCategory === 'Todas' ||
        (activeCategory === 'Favoritos' ? favorites.includes(item.id) : item.category === activeCategory);
      if (!searchQuery) return matchCategory;
      
      const title = normalize(item.title);
      const desc = normalize(item.desc);
      const category = normalize(item.category || '');
      const normQ = normalize(searchQuery);
      
      const matchSearch = title.includes(normQ) || desc.includes(normQ) || category.includes(normQ) || fuzzyMatch(title, normQ);
      return matchCategory && matchSearch;
    })
    .sort((a, b) => {
      if (isEditing) return 0;
      const aFav = favorites.includes(a.id) ? 1 : 0;
      const bFav = favorites.includes(b.id) ? 1 : 0;
      return bFav - aFav;
    });

  return (
    <div className="bento-wrapper">
      <div className={`bento-container ${isEditing ? 'edit-mode-active' : ''}`} style={{ perspective: isEditing ? 'none' : 2000 }}>
        


        {/* DND Context for the Grid */}
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={filteredItems.map(i => i.id)}
            strategy={rectSortingStrategy}
          >
            <AnimatePresence>
              {filteredItems.map((item, index) => (
                <SortableBentoItem 
                  key={item.id} 
                  item={item} 
                  isEditing={isEditing && activeCategory === 'Todas'} 
                  isLarge={isLargeIndex(index)}
                  isAnyDragging={activeId !== null}
                  onRemove={() => removeItem(item)}
                  renderToolInner={renderToolInner}
                />
              ))}
            </AnimatePresence>
          </SortableContext>

          {filteredItems.length === 0 && (
            <div className="bento-empty-state glass-panel">
              <Search size={30} className="empty-state-icon" />
              <h3>Nenhuma ferramenta encontrada</h3>
              <p>
                {activeCategory === 'Favoritos' && !searchQuery
                  ? 'Nenhuma ferramenta fixada ainda. Clique na estrela no canto de qualquer card para fixá-la aqui.'
                  : 'Tente outro termo de busca ou limpe os filtros selecionados.'}
              </p>
              {onClearFilters && (
                <button type="button" className="btn-secondary empty-clear-btn" onClick={onClearFilters}>
                  Limpar filtros
                </button>
              )}
            </div>
          )}

          {/* Drag Overlay to prevent deformation during drag */}
          <DragOverlay>
            {activeId ? (() => {
              const activeItem = items.find(i => i.id === activeId);
              if (!activeItem) return null;
              const activeIndex = filteredItems.findIndex(i => i.id === activeId);
              const isLarge = isLargeIndex(activeIndex);
              
              return (
                <div className={isLarge ? 'bento-col-2' : ''} style={{ width: '100%', height: '100%', pointerEvents: 'none', margin: 0 }}>
                  <BentoCard 
                    className="bento-tool active-tool" 
                    isEditing={true} 
                    isDragging={true}
                  >
                    {renderToolInner(activeItem, isLarge)}
                  </BentoCard>
                </div>
              );
            })() : null}
          </DragOverlay>

        </DndContext>

      </div>

      {isEditing && (
        <motion.div 
          className="hidden-tools-drawer glass-panel"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 50 }}
        >
          <h3>Ferramentas Ocultas</h3>
          {hiddenItems.length === 0 ? (
            <p className="empty-hidden-text">Nenhuma ferramenta oculta.</p>
          ) : (
            <div className="hidden-tools-list">
              {hiddenItems.map(item => {
                const IconComp = ICONS[item?.icon] || FileText;
                return (
                  <div key={item.id} className="hidden-tool-item">
                    <div className="hidden-tool-info">
                      <IconComp size={20} />
                      <span>{item.title}</span>
                    </div>
                    <button className="add-back-btn" onClick={() => restoreItem(item)}>
                      <Plus size={18} /> Adicionar
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      <div className="credits-footer">
        <div className="credit-item">
          Desenvolvido por <span className="highlight-olyrum">Olyrum (Murylo)</span>
        </div>
        <div className="credit-separator">•</div>
        <div className="credit-item">
          Powered by <span className="highlight-gemini">Gemini</span> 
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 0C12 0 14.5 9.5 24 12C24 12 14.5 14.5 12 24C12 24 9.5 14.5 0 12C0 12 9.5 9.5 12 0Z" fill="url(#gemini-gradient)"/>
            <defs>
              <linearGradient id="gemini-gradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#4F8BFF" />
                <stop offset="0.5" stopColor="#A75FFF" />
                <stop offset="1" stopColor="#FF6B6B" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

    </div>
  );
};

export default BentoGrid;
