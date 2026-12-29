import { Gamepad2 } from 'lucide-react';
import { TeamGames } from './TeamGames';
import { useEffect, useRef, useState } from 'react';
import { installHubNavigation } from '@/lib/hub-navigation';
import { supabase } from '@/integrations/supabase/client';
import { readTrustToken } from '@/lib/mfa-trust';
import { AccountMenu } from '@/components/AuthGate';
import { HubLoading } from '@/components/HubLoading';
import { waitForHubFrame } from '@/lib/hub-frame-ready';
import { useHubLoadingHost } from '@/components/useHubLoadingHost';
import { copyElementImage } from '@/lib/snapshot';

/** Mounted only after the shared AuthGate and MfaGate have accepted the session. */
export function HubPortal() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const [account, setAccount] = useState('');
  const [gamesAllowed,setGamesAllowed] = useState(false);
  const [gamesOpen,setGamesOpen] = useState(false);
  const [isHome, setIsHome] = useState(false);
  const gamesToggle=useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!ready || !account) return;
    let active = true;
    void fetch('/api/team-games/capability',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(active)setGamesAllowed(v?.allowed===true);}).catch(()=>{if(active)setGamesAllowed(false);});
    return ()=>{active=false;setGamesAllowed(false);setGamesOpen(false);};
  },[ready,account]);
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (frameReady && doc && account) return installHubNavigation(doc, account);
    return undefined;
  }, [frameReady, account]);
  // The embedded Hub owns navigation (including URL replacement without a reload).
  // Observe its actual view rather than the initial search params.
  useEffect(() => {
    const iframe = frame.current;
    if (!ready || !frameReady || !iframe) return;
    let observer: MutationObserver | undefined;
    const syncView = () => {
      observer?.disconnect();
      const body = iframe.contentDocument?.body;
      const sync = () => {
        const home = body?.classList.contains('v-home') === true;
        setIsHome(home);
        if (!home) setGamesOpen(false);
      };
      sync();
      if (body) {
        observer = new MutationObserver(sync);
        observer.observe(body, { attributes: true, attributeFilter: ['class'] });
      }
    };
    syncView();
    iframe.addEventListener('load', syncView);
    return () => {
      observer?.disconnect();
      iframe.removeEventListener('load', syncView);
    };
  }, [ready, frameReady]);
  const loading = useHubLoadingHost(frame, !frameReady);
  // The child keeps the address in sync; unrelated renders must not reload its frame.
  const [frameSrc] = useState(() => '/hub-content/index.html' + window.location.search);
  useEffect(() => {
    let active = true;
    const sync = async (recover = false) => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return false;
      const trust = readTrustToken();
      try {
        const response = await fetch('/api/hub/session', { method: 'POST', credentials: 'same-origin', headers: {
          Authorization: `Bearer ${data.session.access_token}`, ...(trust ? { 'x-mfa-trust': trust } : {}),
        } });
        if (recover) return active && response.ok && data.session.user.id === frame.current?.dataset['scenarioOwner'];
        if (active) { if (response.ok) setAccount(data.session.user.id); setReady(response.ok); setError(!response.ok); }
      } catch { if (!recover && active) { setReady(false); setError(true); } }
      return false;
    };
    const retried = new WeakSet<HTMLIFrameElement>();
    const recoverCase = async (event: Event) => {
      const target = event.target as HTMLIFrameElement | null;
      if (target?.tagName !== 'IFRAME' || !target.src) return;
      const url = new URL(target.src);
      if (url.origin !== location.origin || url.pathname !== '/hub-content/case-hub.html') return;
      const doc = target.contentDocument;
      if (!doc || !doc.querySelector('pre')?.textContent?.includes('authentication_required')) {
        retried.delete(target);
        return;
      }
      doc.body.textContent = 'Renovando la sesión…';
      if (!retried.has(target)) {
        retried.add(target);
        const ok = await sync(true);
        if (!active || !target.isConnected || target.contentDocument !== doc) return;
        if (ok) { target.src = url.href; return; }
      }
      doc.body.textContent = 'Tu sesión venció. ';
      const retry = doc.createElement('button');
      retry.textContent = 'Volver a ingresar al Hub';
      retry.onclick = () => window.location.reload();
      doc.body.append(retry);
    };
    const capture = (event: Event) => { void recoverCase(event); };
    const syncFrame = (event: Event) => {
      if (event.target === frame.current) frame.current?.contentDocument?.addEventListener('load', capture, true);
    };
    document.addEventListener('load', syncFrame, true);
    void sync();
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === 'TOKEN_REFRESHED' || event === 'MFA_CHALLENGE_VERIFIED') queueMicrotask(() => { void sync(); });
    });
    return () => { document.removeEventListener('load', syncFrame, true); active = false; data.subscription.unsubscribe(); };
  }, []);
  if (!ready && !error) return <HubLoading message="Abriendo el Hub" />;
  if (!ready) return <main className="pulse-main"><div className="auth-card"><h1 className="pulse-h2">Hub comercial</h1><p role="alert">No pudimos abrir tu sesión. Recarga la página o vuelve a ingresar.</p><button className="pill" onClick={() => { void supabase.auth.signOut(); }}>Volver al ingreso</button></div></main>;
  return <div className="hub-portal">
    {loading.visible && <HubLoading complete={loading.complete} message={loading.message || 'Preparando tu página'} onComplete={loading.finish} />}
    <iframe data-scenario-owner={account} ref={frame} className="hub-portal-frame" title="Hub comercial Adereso" onLoad={event => {
      const hubWindow = event.currentTarget.contentWindow as (Window & { copyPricingSummary?: () => Promise<boolean> }) | null;
      const hubDocument = event.currentTarget.contentDocument;
      if (hubWindow && hubDocument) hubWindow.copyPricingSummary = () => {
        const section = hubDocument.getElementById('s5');
        return section ? copyElementImage(section, '#181b22') : Promise.resolve(false);
      };
      void waitForHubFrame(event.currentTarget).then(() => setFrameReady(true)).catch(() => {
        setReady(false); setError(true);
      });
    }} inert={loading.visible || gamesOpen} style={{ visibility: loading.revealed ? 'visible' : 'hidden' }} src={frameSrc} />
    <div className="hub-account-dock" inert={gamesOpen}><AccountMenu collapsed /></div>
    {gamesAllowed && isHome && !loading.visible && !gamesOpen && <button type="button" ref={gamesToggle} className="tg-toggle" onClick={()=>setGamesOpen(true)}><Gamepad2 size={15}/> Juegos</button>}
    {gamesAllowed && isHome && gamesOpen && <TeamGames onClose={()=>{setGamesOpen(false);requestAnimationFrame(()=>gamesToggle.current?.focus());}}/>}
  </div>;
}
