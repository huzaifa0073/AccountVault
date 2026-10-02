<script>
  import { onMount } from 'svelte';
  import { adminSupportApi } from '$lib/support-client.js';
  import { IconChartBar } from '../icons.js';

  const PERIODS = [7, 30, 90];

  let days = 30;
  /** @type {any} */
  let report = null;
  let loading = true;
  let error = '';
  let requestId = 0;

  async function load(next = days) {
    days = next;
    const id = ++requestId;
    loading = true;
    error = '';
    try {
      const data = await adminSupportApi('growth', { days: next });
      if (id === requestId) report = data;
    } catch (err) {
      if (id === requestId) error = err?.message || 'Could not load growth numbers.';
    } finally {
      if (id === requestId) loading = false;
    }
  }

  onMount(() => void load());

  $: byDay = report?.byDay || [];
  $: peak = Math.max(1, ...byDay.map((d) => d.signups));
  $: change = changeLabel(report);
  $: tracked = (report?.channels || []).reduce((sum, c) => sum + c.signups, 0);

  function changeLabel(r) {
    if (!r) return null;
    if (!r.previous) return r.total ? { text: 'first signups in this window', tone: 'up' } : null;
    const pct = Math.round(((r.total - r.previous) / r.previous) * 100);
    if (pct === 0) return { text: `same as the previous ${r.days} days`, tone: 'flat' };
    return { text: `${pct > 0 ? '+' : ''}${pct}% vs the previous ${r.days} days`, tone: pct > 0 ? 'up' : 'down' };
  }

  function shortDate(day) {
    return new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function share(n) {
    return tracked ? Math.round((n / tracked) * 100) : 0;
  }
</script>

<section class="growth" aria-labelledby="growth-heading">
  <div class="head">
    <div class="title">
      <IconChartBar size={17} stroke={1.7} />
      <h2 id="growth-heading">Growth</h2>
    </div>
    <div class="periods" role="group" aria-label="Period">
      {#each PERIODS as p}
        <button type="button" aria-pressed={days === p} class:on={days === p} on:click={() => load(p)}>{p} days</button>
      {/each}
    </div>
  </div>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {:else if !report}
    <p class="muted">Loading signups…</p>
  {:else}
    <div class="summary" class:dim={loading}>
      <div>
        <span class="big">{report.total}</span>
        <span class="label">signup{report.total === 1 ? '' : 's'} in the last {report.days} days</span>
        {#if change}<span class="change {change.tone}">{change.text}</span>{/if}
      </div>
      <div>
        <span class="big">{report.premium}</span>
        <span class="label">of the tracked signups are on Premium now</span>
      </div>
    </div>

    <div class="chart" class:dim={loading} aria-label="Signups per day">
      <div class="bars" style="--cols: {byDay.length}">
        {#each byDay as d, i (d.day)}
          <div class="col" title="{shortDate(d.day)}: {d.signups} signup{d.signups === 1 ? '' : 's'}">
            <div class="bar" class:today={i === byDay.length - 1} class:zero={!d.signups} style="height: {(d.signups / peak) * 100}%"></div>
          </div>
        {/each}
      </div>
      <div class="axis">
        <span>{byDay[0] ? shortDate(byDay[0].day) : ''}</span>
        <span>Peak {peak} a day</span>
        <span>Today</span>
      </div>
    </div>

    {#if report.total === 0}
      <p class="muted">No signups in the last {report.days} days yet.</p>
    {:else}
      <div class="tables">
        <div class="table">
          <h3>Where signups came from</h3>
          <table>
            <thead><tr><th>Channel</th><th class="n">Signups</th><th class="n">Premium</th></tr></thead>
            <tbody>
              {#each report.channels as c (c.channel)}
                <tr>
                  <td>
                    <span class="channel">{c.channel}</span>
                    <span class="share"><span style="width: {share(c.signups)}%"></span></span>
                  </td>
                  <td class="n">{c.signups}</td>
                  <td class="n">{c.premium || '—'}</td>
                </tr>
              {/each}
              {#if report.untracked}
                <tr class="untracked">
                  <td>Not tracked <span class="hint">signed up before tracking started on Sep 30</span></td>
                  <td class="n">{report.untracked}</td>
                  <td class="n">—</td>
                </tr>
              {/if}
            </tbody>
          </table>
        </div>
        {#if report.campaigns.length}
          <div class="table">
            <h3>Campaigns</h3>
            <table>
              <thead><tr><th>Campaign</th><th class="n">Signups</th><th class="n">Premium</th></tr></thead>
              <tbody>
                {#each report.campaigns as c (`${c.source}|${c.medium}|${c.campaign}`)}
                  <tr>
                    <td><span class="channel">{c.campaign}</span><span class="hint">{c.source}{c.medium ? ` / ${c.medium}` : ''}</span></td>
                    <td class="n">{c.signups}</td>
                    <td class="n">{c.premium || '—'}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>
    {/if}

    <p class="tip">
      Tag every link you post so it shows up here, for example
      <code>loginscout.com/?utm_source=tiktok&amp;utm_medium=video&amp;utm_campaign=alt37</code>.
      Untagged visits from other sites are listed by site name.
    </p>
  {/if}
</section>

<style>
  .growth {
    display: grid;
    gap: 14px;
    padding: 16px;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-lg);
    background: var(--color-paper);
  }
  .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
  .title { display: flex; align-items: center; gap: 8px; }
  h2 { font-size: 15px; font-weight: 600; }
  h3 { font-size: 12px; font-weight: 600; color: var(--color-mute); margin-bottom: 6px; }
  .periods { display: inline-flex; gap: 2px; padding: 2px; border: 1px solid var(--color-line); border-radius: 10px; background: var(--color-paper-2); }
  .periods button { height: 28px; padding: 0 10px; border-radius: 8px; font-size: 12px; font-weight: 600; color: var(--color-mute); }
  .periods button.on { background: var(--color-paper); color: var(--color-ink); box-shadow: 0 0 0 1px var(--color-line); }
  .periods button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 1px; }

  .summary { display: flex; flex-wrap: wrap; gap: 10px 32px; }
  .summary > div { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; }
  .big { font-size: 28px; font-weight: 650; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
  .label { font-size: 13px; color: var(--color-mute); }
  .change { font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 999px; background: var(--color-paper-2); color: var(--color-mute); }
  .change.up { color: var(--color-ok); background: color-mix(in oklab, var(--color-ok) 12%, var(--color-paper)); }
  .change.down { color: var(--color-danger); background: color-mix(in oklab, var(--color-danger) 10%, var(--color-paper)); }
  .dim { opacity: 0.55; transition: opacity 150ms; }

  .chart { display: grid; gap: 6px; }
  .bars { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); align-items: end; gap: 2px; height: 120px; padding-top: 4px; border-bottom: 1px solid var(--color-line); }
  .col { height: 100%; display: flex; align-items: flex-end; }
  .bar { width: 100%; min-height: 2px; border-radius: 3px 3px 0 0; background: color-mix(in oklab, var(--color-accent) 70%, var(--color-paper)); }
  .bar.today { background: var(--color-accent); }
  .bar.zero { background: var(--color-line); }
  .axis { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; color: var(--color-mute); font-variant-numeric: tabular-nums; }

  .tables { display: grid; gap: 14px; }
  @media (min-width: 900px) { .tables { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .table { min-width: 0; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; font-size: 11px; font-weight: 600; color: var(--color-mute); padding: 6px 8px; border-bottom: 1px solid var(--color-line); }
  td { padding: 7px 8px; border-bottom: 1px solid var(--color-line); vertical-align: top; }
  tr:last-child td { border-bottom: 0; }
  .n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; width: 70px; }
  .channel { display: block; color: var(--color-ink); font-weight: 550; overflow-wrap: anywhere; }
  .share { display: block; height: 4px; margin-top: 4px; border-radius: 999px; background: var(--color-paper-2); overflow: hidden; }
  .share span { display: block; height: 100%; background: var(--color-accent); border-radius: inherit; }
  .hint { display: block; font-size: 11px; color: var(--color-mute); }
  .untracked td { color: var(--color-mute); }

  .tip { font-size: 12px; color: var(--color-mute); line-height: 1.5; }
  .tip code { font-size: 11px; overflow-wrap: anywhere; color: var(--color-ink); }
  .muted { font-size: 13px; color: var(--color-mute); }
  .error { font-size: 13px; color: var(--color-danger); }
</style>
