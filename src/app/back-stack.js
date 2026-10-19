/*
  Phone Back closes the top popup (sheet, dialog, account details, open message)
  instead of leaving the page, like a native app.

  Every open popup owns one history entry above the page, tagged with its depth.
  Back lands on a lower depth, so every popup above it closes. Closing a popup
  any other way takes its entry back off. Several popups that close together
  (Delete confirm plus the account it was on) go back in one step, and a popup
  that swaps for another (message -> mailbox list) reuses its entry.
*/

export const DEPTH_KEY = 'rdLayerDepth';

const depthOf = (state) => Number(state?.[DEPTH_KEY]) || 0;

/** @param {Pick<Window, 'history' | 'addEventListener'>} win */
export function createBackStack(win) {
  /** @type {{ onBack: () => boolean | void }[]} Open popups, oldest first. */
  const active = [];
  /** Our entries above the page entry right now. */
  let entries = 0;
  /** Depth we are going back to ourselves; that popstate is not a user Back. */
  let expecting = null;
  let scheduled = false;
  let listening = false;
  /** @type {(() => void)[]} */
  let settledWaiters = [];

  function settle() {
    if (expecting !== null || scheduled) return;
    const waiters = settledWaiters;
    settledWaiters = [];
    // Wait for every popstate listener (SvelteKit's too) to finish, or a
    // navigation started here would be cancelled by SvelteKit's Back handling.
    for (const resolve of waiters) setTimeout(resolve, 0);
  }

  function onPopState(event) {
    const depth = depthOf(event.state);
    if (expecting !== null) {
      const ours = depth === expecting;
      expecting = null;
      entries = depth;
      if (ours) {
        schedule();
        settle();
        return;
      }
    }
    entries = depth;
    const closing = active.splice(depth);
    const stays = [];
    for (const layer of [...closing].reverse()) {
      // A popup can refuse (unsaved message asks first); it keeps its place.
      if (layer.onBack() === false) stays.unshift(layer);
    }
    active.splice(depth, 0, ...stays);
    schedule();
  }

  function flush() {
    scheduled = false;
    if (expecting !== null) return; // runs again once our own Back lands
    // A real page navigation leaves our entries behind; trust where the browser is.
    entries = depthOf(win.history.state);
    const want = active.length;
    if (want > entries) {
      for (let depth = entries + 1; depth <= want; depth += 1) {
        win.history.pushState({ ...(win.history.state || {}), [DEPTH_KEY]: depth }, '');
      }
      entries = want;
    } else if (want < entries) {
      expecting = want;
      win.history.go(want - entries);
    }
    settle();
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(flush);
  }

  /**
   * @param {() => boolean | void} onBack close the popup; return false to stay open
   * @param {() => boolean} [when] only take part when this is true at open time
   */
  function layer(onBack, when = () => true) {
    const entry = { onBack };

    function deactivate() {
      const index = active.indexOf(entry);
      if (index === -1) return;
      active.splice(index, 1);
      schedule();
    }

    return {
      /** Keep in step with the popup: `$: layer.sync(open)`. */
      sync(open) {
        if (!listening) {
          listening = true;
          win.addEventListener('popstate', onPopState);
        }
        const isActive = active.includes(entry);
        if (open && !isActive && when()) {
          active.push(entry);
          schedule();
        } else if (!open && isActive) {
          deactivate();
        }
      },
      /** Close, wait until its history entry is gone, then run `next` (e.g. go to another page). */
      closeThen(next) {
        deactivate();
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          next();
        };
        settledWaiters.push(finish);
        setTimeout(finish, 500);
        settle();
      },
      /** The popup's component is gone. */
      dispose: deactivate
    };
  }

  return { layer };
}
