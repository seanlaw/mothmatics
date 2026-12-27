// A tab that was open during a deploy, or a cached page, keeps running the old game.
// When the published page points at a newer script, reload once to pick it up.
export async function reloadIfOutdated() {
  try {
    const mine = import.meta.url.split('/').pop();
    const page = await (await fetch(location.pathname, { cache: 'no-store' })).text();
    const latest = page.match(/assets\/(index-[\w-]+\.js)/)?.[1];
    if (!latest || latest === mine || sessionStorage.getItem('reloaded-for') === latest) return;
    sessionStorage.setItem('reloaded-for', latest);
    location.reload();
  } catch {
    // Offline or blocked: keep playing the version we have.
  }
}
