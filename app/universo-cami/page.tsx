'use client';

import { useMemo, useState } from 'react';
import {
  Home, Images, BookHeart, MessageCircle, Settings, Heart, Star,
  Plus, Search, MoonStar, Sparkles, LockKeyhole, Send, ArrowUpRight,
  ImagePlus, Bookmark, SlidersHorizontal
} from 'lucide-react';
import styles from './universo-cami.module.css';

type Section = 'home' | 'gallery' | 'memories' | 'cami' | 'settings';

const navigation: { id: Section; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Inicio', Icon: Home },
  { id: 'gallery', label: 'Galería', Icon: Images },
  { id: 'memories', label: 'Recuerdos', Icon: BookHeart },
  { id: 'cami', label: 'Cami', Icon: MessageCircle },
  { id: 'settings', label: 'Ajustes', Icon: Settings },
];

export default function UniversoCamiPage() {
  const [section, setSection] = useState<Section>('home');
  const [showFavorites, setShowFavorites] = useState(false);
  const [note, setNote] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<string[]>([]);

  const title = useMemo(() => ({
    home: 'Nuestro pequeño universo',
    gallery: 'Galería privada',
    memories: 'Recuerdos y notas',
    cami: 'Un ratito para conversar',
    settings: 'Tu espacio, a tu manera',
  }[section]), [section]);

  function addNote() {
    const value = note.trim();
    if (!value) return;
    setNotes((current) => [value, ...current]);
    setNote('');
  }

  function sendMessage() {
    const value = message.trim();
    if (!value) return;
    setMessages((current) => [...current, value]);
    setMessage('');
  }

  return (
    <main className={styles.shell}>
      <div className={styles.stars} aria-hidden="true" />
      <header className={styles.topbar}>
        <a className={styles.brand} href="/universo-cami" aria-label="Universo Cami, inicio">
          <span className={styles.brandMark}><MoonStar size={21} /></span>
          <span><small>ESPACIO PRIVADO</small><strong>Universo Cami</strong></span>
        </a>
        <span className={styles.privateTag}><LockKeyhole size={12} /> PRIVADO</span>
      </header>

      <section className={styles.content}>
        <div className={styles.pageHeading}>
          <div><span className={styles.eyebrow}>UN LUGAR NUESTRO</span><h1>{title}</h1></div>
          <Sparkles className={styles.headingSparkle} size={22} />
        </div>

        {section === 'home' && (
          <>
            <section className={styles.banner}>
              <div className={styles.bannerPhoto}>
                <div className={styles.bannerPlaceholder}>
                  <ImagePlus size={30} />
                  <span>Banner principal de Cami</span>
                  <small>La foto del bot se incorporará al conectar la galería privada.</small>
                </div>
              </div>
              <div className={styles.bannerCopy}>
                <span className={styles.eyebrow}>BIENVENIDO A CASA</span>
                <h2>Un universo de momentos, recuerdos y complicidad.</h2>
                <p>Un espacio íntimo para guardar lo que importa y volver cuando quieras.</p>
                <button className={styles.glowButton} onClick={() => setSection('gallery')}>Entrar a la galería <ArrowUpRight size={16} /></button>
              </div>
            </section>
            <div className={styles.quickGrid}>
              <button className={styles.quickCard} onClick={() => setSection('gallery')}><Images /><strong>Galería</strong><span>Fotos y favoritos</span></button>
              <button className={styles.quickCard} onClick={() => setSection('memories')}><BookHeart /><strong>Recuerdos</strong><span>Notas y momentos</span></button>
              <button className={styles.quickCard} onClick={() => setSection('cami')}><MessageCircle /><strong>Conversar</strong><span>Un espacio para hablar</span></button>
            </div>
            <p className={styles.privacyLine}><LockKeyhole size={14} /> Diseñado para acceso privado. La autenticación y el almacenamiento seguro se conectarán en la etapa de backend.</p>
          </>
        )}

        {section === 'gallery' && (
          <section className={styles.panel}>
            <div className={styles.sectionToolbar}>
              <div><h2>Mis imágenes</h2><p>Las fotos que ya están en el bot se conectarán desde la VPS.</p></div>
              <button className={styles.filterButton} onClick={() => setShowFavorites(!showFavorites)}><Star size={15} /> {showFavorites ? 'Ver todo' : 'Favoritos'}</button>
            </div>
            <div className={styles.emptyGallery}>
              <div className={styles.emptyIcon}><Images size={29} /></div>
              <h3>{showFavorites ? 'Tus favoritos van a vivir acá' : 'Tu galería está preparada'}</h3>
              <p>Esta pantalla queda lista para mostrar las imágenes de <strong>/opt/afinidad-nocturna/gallery</strong> cuando integremos la API privada. No hace falta que vuelvas a enviarlas.</p>
              <span className={styles.statusPill}><LockKeyhole size={12} /> Conexión pendiente · sin datos ficticios</span>
            </div>
          </section>
        )}

        {section === 'memories' && (
          <section className={styles.panel}>
            <div className={styles.sectionToolbar}><div><h2>Pequeños grandes momentos</h2><p>Un rincón para notas que quieras conservar.</p></div><BookHeart size={22} /></div>
            <div className={styles.noteComposer}>
              <label htmlFor="memory-note">Escribí una nota</label>
              <textarea id="memory-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Un recuerdo, una idea, algo que no querés olvidar…" rows={3} />
              <button className={styles.glowButton} onClick={addNote}><Plus size={16} /> Guardar en esta vista</button>
              <small>Por ahora se conserva sólo mientras esta pantalla está abierta. La persistencia privada se implementará con el backend.</small>
            </div>
            {notes.length > 0 ? <div className={styles.noteList}>{notes.map((item, index) => <article className={styles.noteCard} key={index}><Heart size={15} /><p>{item}</p></article>)}</div> : <div className={styles.subtleEmpty}><Bookmark size={19} /><span>Tus recuerdos guardados aparecerán acá.</span></div>}
          </section>
        )}

        {section === 'cami' && (
          <section className={styles.panel}>
            <div className={styles.chatHeader}><div className={styles.camiAvatar}>C</div><div><h2>Cami</h2><p>Espacio de conversación · integración pendiente</p></div><span className={styles.onlineDot} /></div>
            <div className={styles.chatArea}>
              <div className={styles.chatIntro}><MoonStar size={24} /><p>Este será nuestro espacio de conversación, conectado al servicio de IA cuando integremos el backend.</p></div>
              {messages.map((item, index) => <div className={styles.userBubble} key={index}>{item}</div>)}
            </div>
            <form className={styles.messageForm} onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
              <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Escribí un mensaje de prueba…" aria-label="Mensaje de prueba" />
              <button className={styles.sendButton} type="submit" aria-label="Agregar mensaje de prueba"><Send size={17} /></button>
            </form>
            <p className={styles.disclaimer}>Los mensajes de esta maqueta son locales y no se envían a ningún servicio.</p>
          </section>
        )}

        {section === 'settings' && (
          <section className={styles.panel}>
            <div className={styles.sectionToolbar}><div><h2>Identidad visual</h2><p>Las decisiones que definimos juntos.</p></div><SlidersHorizontal size={22} /></div>
            <div className={styles.settingsList}>
              <div><span>Fondo</span><strong>Noche violeta y estrellas</strong></div>
              <div><span>Botones</span><strong>Violeta intenso con resplandor</strong></div>
              <div><span>Íconos</span><strong>Lineales, finos y plateados</strong></div>
              <div><span>Navegación</span><strong>Cinco accesos principales</strong></div>
              <div><span>Privacidad</span><strong>Espacio privado, sin secciones públicas</strong></div>
            </div>
            <div className={styles.securityNotice}><LockKeyhole size={18} /><p>Antes de publicar, vamos a incorporar inicio de sesión, autorización por usuario y protección de las rutas y de la galería.</p></div>
          </section>
        )}
      </section>

      <nav className={styles.bottomNav} aria-label="Navegación principal">
        {navigation.map(({ id, label, Icon }) => (
          <button key={id} className={section === id ? styles.navActive : ''} onClick={() => setSection(id)} aria-current={section === id ? 'page' : undefined}>
            <Icon size={19} strokeWidth={1.65} /><span>{label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
