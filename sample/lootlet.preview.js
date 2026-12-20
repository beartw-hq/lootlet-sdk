// Lootlet placement state machine. The attached renderer handles playback and any network activity.
(function (root, build) {
  const api = build();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LootletPreview = api;
})(globalThis, function () {
  'use strict';

  // The coding agent maps real game events to phases. Unrecognized events stay ad-free.
  function plan(game) {
    if (!Array.isArray(game?.events)) throw Error('Expected an events array.');
    const ids = new Set();
    return game.events.map(event => {
      if (!event || typeof event.id !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(event.id)
          || ids.has(event.id)) throw Error('Use unique snake_case event IDs.');
      const {id, phase, reward} = event;
      ids.add(id);
      if (phase === 'failed' && typeof reward === 'string' && reward.trim() && reward.length <= 80) {
        return {id, format:'rewarded', reward:reward.trim(), reason:'Optional bonus after a failed attempt'};
      }
      if (phase === 'between_rounds') {
        return {id, format:'interstitial', reason:'After results, once per session'};
      }
      if (phase === 'menu' && event.reservedSlot === true) {
        return {id, format:'banner', reason:'Reserved menu space away from controls'};
      }
      return {id, format:null, reason:'No eligible break or reserved space'};
    });
  }

  function create(game, approvedIds = []) {
    const slots = new Map(plan(game).filter(x => x.format && approvedIds.includes(x.id)).map(x => [x.id, Object.freeze(x)]));
    let active = null, busy = null, used = false, capped = false;

    // Call on every state transition, including the start of active play.
    function enter(eventId) {
      if (busy) {
        const previous = busy;
        busy = null;
        previous.abort();
      }
      const next = slots.get(eventId) || null;
      active = next?.format === 'interstitial' && capped ? null : next;
      used = false;
      return active;
    }

    // The adapter selects a local preview or a server-authorized renderer.
    // It resolves to completed, skipped or unfilled. Clean up its UI on abort.
    async function show(id, {click, render, timeoutMs = 15000} = {}) {
      const slot = active;
      const result = status => ({status, grant: status === 'completed' && slot?.format === 'rewarded'});
      if (!slot || slot.id !== id || slot.format === 'banner' || used || busy) return result('blocked');
      if (slot.format === 'rewarded' && !(typeof Event === 'function' && click instanceof Event &&
          click.type === 'click' && click.isTrusted)) return result('opt_in_required');
      if (typeof render !== 'function') return result('unfilled');
      const controller = new AbortController();
      const signal = controller.signal;
      busy = controller;
      used = true;
      let timer, started = false, expired = false;
      try {
        let expire;
        const cutoff = new Promise(resolve => {
          expire = () => { expired = true; resolve('timeout'); };
          timer = setTimeout(expire, Math.min(30000, Math.max(1, timeoutMs)));
          signal.addEventListener('abort', () => resolve('cancelled'), {once:true});
        });
        // Replace the load deadline once, only when the player starts playback.
        function onPlaybackStart() {
          if (started || expired || signal.aborted || busy !== controller) return;
          started = true;
          clearTimeout(timer);
          timer = setTimeout(expire, 90000);
        }
        const status = await Promise.race([cutoff, render({slot,signal,onPlaybackStart})]);
        if (busy !== controller) return result('cancelled');
        if (slot.format === 'interstitial' && ['completed','skipped'].includes(status)) capped = true;
        return result(['completed','skipped','unfilled','timeout'].includes(status) ? status : 'unfilled');
      } catch {
        return result(busy === controller ? 'unfilled' : 'cancelled');
      } finally {
        clearTimeout(timer);
        if (busy === controller) busy = null;
        controller.abort();
      }
    }
    return Object.freeze({enter, show});
  }
  return Object.freeze({plan, create});
});

globalThis.lootlet = globalThis.LootletPreview.create({"events":[{"id":"race_active","phase":"playing"},{"id":"time_up","phase":"failed","reward":"10 extra seconds"},{"id":"results","phase":"between_rounds"},{"id":"main_menu","phase":"menu","reservedSlot":true}]},["time_up","results","main_menu"]);
