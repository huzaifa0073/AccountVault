<script>
  import CopyButton from '../CopyButton.svelte';
  import { IconChevronDown, IconExternalLink } from '../../icons.js';
  import {
    CLAUDE_CODE_SIGN_IN,
    CONNECTOR_URL,
    claudeAddLink,
    claudeCodeCommand,
    cursorInstallLink,
    geminiCommand,
    vscodeInstallLink
  } from '../../connector-links.js';

  /** Per-app setup for the LoginScout AI connector. Steps checked against each vendor's docs on 2026-11-11. */
  const cursorJson = JSON.stringify({ mcpServers: { loginscout: { url: CONNECTOR_URL } } }, null, 2);
  const vscodeJson = JSON.stringify({ servers: { loginscout: { type: 'http', url: CONNECTOR_URL } } }, null, 2);
  const antigravityJson = JSON.stringify({ mcpServers: { loginscout: { serverUrl: CONNECTOR_URL } } }, null, 2);

  const apps = [
    {
      id: 'claude',
      name: 'Claude',
      note: 'claude.ai, the Claude desktop app and the Claude phone app. Every Claude plan; on Free you can have one custom connector. On Team and Enterprise, an Owner adds it first.',
      button: { label: 'Add to Claude', href: claudeAddLink() },
      steps: [
        'On a computer, open claude.ai or the Claude desktop app and go to Customize, then Connectors. The Add to Claude button opens this with everything filled in.',
        'Click Add, then Add custom connector. Name: LoginScout. URL: https://loginscout.com/mcp. Click Continue.',
        'Keep the sign-in settings Claude marks as Detected, then click Add, then Connect.',
        'Sign in to LoginScout and click Allow. Back in Claude, LoginScout shows as Connected. It also appears in the Claude desktop and phone apps.',
        'In a chat, click + at the bottom left, open Connectors and turn LoginScout on.'
      ]
    },
    {
      id: 'chatgpt',
      name: 'ChatGPT',
      note: 'Paid plans, added on chatgpt.com in a computer browser. OpenAI is still rolling this out, so the option can be missing on some Plus accounts, and saving logins (not just reading them) is only promised on Business and Enterprise, where an admin adds it.',
      steps: [
        'Open chatgpt.com, click Plugins in the sidebar, then +, then Add custom MCP server.',
        'Name: LoginScout. Server URL: https://loginscout.com/mcp. Keep Authentication on OAuth and leave the client ID and secret empty.',
        'Tick that you understand the risk, then create it.',
        'Install it: go to Plugins, then Personal (or open chatgpt.com/plugins?view=personal), open LoginScout and click +. If it asks, click Connect.',
        'When the LoginScout page opens (while installing, or the first time you use it), sign in and click Allow. If nothing opens, allow pop-ups for chatgpt.com.',
        'In a chat, type @ and pick LoginScout, then ask. To be asked before every look-up, set Settings, Plugins, Permissions to Always ask.'
      ]
    },
    {
      id: 'claude-code',
      name: 'Claude Code',
      note: 'The terminal app. Run these in PowerShell, Command Prompt or Terminal, not inside a Claude session.',
      commands: [claudeCodeCommand(), CLAUDE_CODE_SIGN_IN, 'claude mcp list'],
      steps: [
        'Run the first command. It adds LoginScout for every folder.',
        'Run the second command (or type /mcp in Claude Code, pick loginscout and choose Authenticate). Your browser opens LoginScout.',
        'Sign in to LoginScout and click Allow. Claude Code shows you are signed in.',
        'Run claude mcp list to check: loginscout should say Connected. Start a new Claude Code session and ask it to use LoginScout.'
      ]
    },
    {
      id: 'cursor',
      name: 'Cursor',
      note: 'Cursor’s editor and its agent CLI. Update Cursor first if the button does nothing.',
      button: { label: 'Add to Cursor', href: cursorInstallLink() },
      code: { label: 'Or add this to ~/.cursor/mcp.json', text: cursorJson },
      steps: [
        'Click Add to Cursor and let your browser open Cursor. Check the name is loginscout and the URL is https://loginscout.com/mcp, then click Install.',
        'In Customize, MCPs, loginscout says it needs authentication. Click Authenticate.',
        'Sign in to LoginScout and click Allow, then go back to Cursor. loginscout shows as Connected with 4 tools.'
      ]
    },
    {
      id: 'vscode',
      name: 'VS Code',
      note: 'With GitHub Copilot (any plan, including Free). On Copilot Business or Enterprise, MCP servers must be allowed by your organization.',
      button: { label: 'Add to VS Code', href: vscodeInstallLink() },
      code: { label: 'Or put this in .vscode/mcp.json for one project', text: vscodeJson },
      steps: [
        'Click Add to VS Code and let your browser open VS Code. Check the URL is https://loginscout.com/mcp, then click Install.',
        'If VS Code asks to trust the server, click Trust. When it says loginscout wants to sign in, click Allow.',
        'Sign in to LoginScout in your browser and click Allow, then return to VS Code.',
        'By hand instead: run MCP: Add Server from the Command Palette, pick HTTP, paste the link, name it loginscout and choose Global.'
      ]
    },
    {
      id: 'other',
      name: 'Other apps',
      note: 'Any app that supports remote MCP servers with sign-in, such as Google Antigravity or Gemini CLI.',
      commands: [geminiCommand()],
      code: { label: 'Google Antigravity: add this under mcpServers in ~/.gemini/config/mcp_config.json', text: antigravityJson },
      steps: [
        'Google Antigravity (free): add the setting below, click Authenticate, sign in to LoginScout and click Allow, then paste the code the browser shows back into Antigravity.',
        'Gemini CLI (needs a paid Gemini API key or a Gemini Code Assist Standard or Enterprise license): run the command above, start gemini and type /mcp auth loginscout, then sign in and click Allow.',
        'Any other app: add a remote MCP server (Streamable HTTP) with the URL https://loginscout.com/mcp. Leave client ID, client secret and API key empty: the app introduces itself to LoginScout.',
        'Start the app’s sign-in (often called Connect or Authenticate), sign in to LoginScout and click Allow.'
      ]
    }
  ];

  function openApp(id) {
    const details = document.getElementById(`setup-${id}`);
    if (details) details.open = true;
  }
</script>

<section id="setup" class="scroll-mt-24 border-t border-[var(--color-line)] py-16 md:py-20">
  <div class="mx-auto max-w-3xl px-5">
    <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">Set it up in your app</h2>
    <p class="mt-4 text-[16px] leading-[1.75] text-ink-2">
      The connector link is the same for every app. Copy it here, then follow the steps for your app.
    </p>
    <div
      class="mt-5 flex h-12 items-center gap-2 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-4 pr-1.5"
    >
      <code class="min-w-0 flex-1 truncate font-mono text-[15px] text-ink">{CONNECTOR_URL}</code>
      <CopyButton value={CONNECTOR_URL} label="Copy connector link" />
    </div>

    <nav class="mt-6 flex flex-wrap gap-2" aria-label="Jump to your app">
      {#each apps as app (app.id)}
        <a
          class="rounded-full border border-[var(--color-line)] px-3.5 py-1.5 text-[13px] font-medium text-ink hover:bg-[var(--color-paper-2)]"
          href={`#setup-${app.id}`}
          on:click={() => openApp(app.id)}>{app.name}</a
        >
      {/each}
    </nav>

    <div class="mt-6 grid gap-3">
      {#each apps as app, index (app.id)}
        <details
          id={`setup-${app.id}`}
          class="scroll-mt-24 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
          open={index === 0}
        >
          <summary class="flex cursor-pointer list-none items-start justify-between gap-4 text-[17px] font-semibold tracking-[-0.02em] text-ink">
            <span>
              {app.name}
              <span class="mt-1 block text-[14px] font-normal leading-relaxed tracking-normal text-mute">{app.note}</span>
            </span>
            <span class="setup-chevron mt-1 shrink-0 text-mute" aria-hidden="true"><IconChevronDown size={18} stroke={1.8} /></span>
          </summary>

          {#if app.button}
            <a
              class="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[var(--color-cta)] px-5 text-[14px] font-medium text-[var(--color-cta-fg)] hover:bg-[var(--color-cta-hover)]"
              href={app.button.href}
              target="_blank"
              rel="noopener"
            >
              {app.button.label}
              <IconExternalLink size={14} stroke={1.9} />
            </a>
          {/if}

          {#if app.commands}
            <div class="mt-4 grid gap-2">
              {#each app.commands as command}
                <div class="flex items-center gap-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-3 pr-1">
                  <code class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-2.5 font-mono text-[13px] text-ink">{command}</code>
                  <CopyButton value={command} label="Copy command" />
                </div>
              {/each}
            </div>
          {/if}

          <ol class="mt-4 grid list-decimal gap-2 pl-5 text-[15px] leading-relaxed text-ink-2">
            {#each app.steps as step}
              <li>{step}</li>
            {/each}
          </ol>

          {#if app.code}
            <p class="mt-4 text-[13px] text-mute">{app.code.label}:</p>
            <div class="mt-2 flex items-start gap-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-3 pr-1 pt-1">
              <pre class="min-w-0 flex-1 overflow-x-auto py-2 font-mono text-[12px] leading-relaxed text-ink">{app.code.text}</pre>
              <CopyButton value={app.code.text} label="Copy configuration" />
            </div>
          {/if}
        </details>
      {/each}
    </div>

    <p class="mt-6 text-[13px] leading-relaxed text-mute">
      App menus change often. These steps were checked against each app’s own help pages in November 2026. If a button has a
      different name in your version, look for “connector”, “MCP server” or “integration” in its settings.
    </p>
  </div>
</section>

<style>
  .setup-chevron {
    transition: transform 160ms ease;
  }

  details[open] .setup-chevron {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .setup-chevron {
      transition: none;
    }
  }
</style>
