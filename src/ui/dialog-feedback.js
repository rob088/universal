// Gesprächs-Rückmeldung (Shiva, Iteration 1): Solange ein Gespräch offen ist, tritt das HUD zurück und der
// Bedien-Hinweis verschwindet (die Eingabe ist gesperrt). Hört auf dialog:open/close und, als Rückfall ohne Ereignisse,
// auf die Klasse 'udlg-open', die die Engine an <body> setzt. Schaltet selbst keine Eingabe um (das macht Ara in onOpen/onClose).
export function createDialogFeedback(o = {}) {
  const doc = (o.root && o.root.ownerDocument) || document;
  const body = doc.body;
  let byEvent = false, current = null;
  const sync = () => body.classList.toggle('uhud-gesperrt', byEvent || body.classList.contains('udlg-open'));
  const mo = new MutationObserver(sync);
  mo.observe(body, { attributes: true, attributeFilter: ['class'] });
  return {
    open(p) { byEvent = true; current = p || null; sync(); },
    close() { byEvent = false; current = null; sync(); },
    get isLocked() { return body.classList.contains('uhud-gesperrt'); },
    get current() { return current; },
    destroy() { mo.disconnect(); body.classList.remove('uhud-gesperrt'); },
  };
}
