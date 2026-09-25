<script>
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import UsernameGeneratorTool from '$redesign/components/tools/UsernameGeneratorTool.svelte';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/username-generator');

  const rules = [
    { platform: 'Roblox', length: '3–20', allowed: 'Letters, numbers, one underscore (not first or last)', change: '1,000 Robux per username change; display name free every 7 days', href: '/roblox-username-generator' },
    { platform: 'Fortnite / Epic', length: '3–16', allowed: 'Letters, numbers, dashes, underscores, periods', change: 'Free, once every 2 weeks', href: '/fortnite-name-generator' },
    { platform: 'Xbox', length: 'Up to 12', allowed: 'Letters, numbers, spaces; starts with a letter', change: 'First change free, then paid', href: '/gamertag-generator' },
    { platform: 'PlayStation', length: '3–16', allowed: 'Letters, numbers, hyphens, underscores; starts with a letter', change: 'First change free, then paid', href: '/gamertag-generator' },
    { platform: 'Discord', length: '2–32', allowed: 'Lowercase letters, numbers, underscores, periods', change: 'In user settings', href: '' },
    { platform: 'Minecraft', length: '3–16', allowed: 'Letters, numbers, underscores', change: 'In your Minecraft profile', href: '' }
  ];

  const faqs = [
    {
      question: 'Are these usernames available?',
      answer:
        'We cannot check. Only the platform knows which names are taken. Every idea already fits the platform’s length and character rules, so try a few in the sign-up form. If one is taken, turn on Add numbers or tap More names.'
    },
    {
      question: 'Is this an AI username generator?',
      answer:
        'No model is involved. It mixes hand-picked word lists with each platform’s naming rules, right in your browser. That is why every result fits: AI chatbots often suggest names that are too long or use characters the platform rejects.'
    },
    {
      question: 'Can I put my own name in it?',
      answer:
        'Yes. Type a name or word and most ideas will include it. Avoid your full real name or birth year in a public username; it makes you easier to find and your password easier to guess.'
    },
    {
      question: 'Can usernames have symbols or spaces?',
      answer:
        'It depends on the platform. Xbox allows spaces, Discord allows periods, PlayStation allows hyphens, and Roblox allows one underscore. Pick your platform above and the generator follows its rules.'
    },
    {
      question: 'Is the username generator free?',
      answer: 'Yes. No signup, no limit, and nothing you type is sent to a server.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Username generator questions"
  kicker="Username generator"
  heading="Gaming username generator"
  lede="Get username and gamertag ideas that already fit the rules for Roblox, Fortnite, Xbox, PlayStation, Discord, Minecraft, and Twitch. Pick a style, add your name if you like, and copy."
>
  <svelte:fragment slot="tool"><UsernameGeneratorTool /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>Username rules by platform</h2>
      <p>Every platform limits length and characters differently. These are the rules the generator follows.</p>
      <div class="tool-table-wrap">
        <table class="tool-table">
          <caption class="sr-only">Username rules for popular gaming platforms</caption>
          <thead>
            <tr>
              <th scope="col">Platform</th>
              <th scope="col">Length</th>
              <th scope="col">Allowed</th>
              <th scope="col">Changing it</th>
            </tr>
          </thead>
          <tbody>
            {#each rules as row}
              <tr>
                <th scope="row">{#if row.href}<a href={row.href}>{row.platform}</a>{:else}{row.platform}{/if}</th>
                <td>{row.length}</td>
                <td>{row.allowed}</td>
                <td>{row.change}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p>
        Want ideas tuned to one game? Try the <a href="/roblox-username-generator">Roblox username generator</a>, the
        <a href="/fortnite-name-generator">Fortnite name generator</a>, or the
        <a href="/gamertag-generator">Xbox and PS5 gamertag generator</a>.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>How to pick a name you will not regret</h2>
      <ul>
        <li><strong>Say it out loud.</strong> Teammates will call it on voice chat. Short and pronounceable beats clever and unreadable.</li>
        <li><strong>Leave out personal details.</strong> Real names, birth years, schools, and towns help strangers find you and help attackers guess your passwords and security answers.</li>
        <li><strong>Check it everywhere at once.</strong> The same name on Discord, Twitch, and your main game makes you easier to find for the right people.</li>
        <li><strong>Think about changing it later.</strong> Some platforms charge for a new name, so a name that ages well saves money.</li>
        <li><strong>Do not copy a streamer or a brand.</strong> Impersonation gets names reset and accounts banned.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Got a name? Lock down the account</h2>
      <p>
        A good name is worth protecting. Give the new account its own password from the
        <a href="/password-generator">password generator</a>, turn on two-factor authentication, and write down where the
        recovery email goes.
      </p>
      <p>
        Juggling a main and a few alts? Keep the username, password, 2FA key, and notes for each one on its own card in a
        <a href="/guides/organize-gaming-alt-accounts">vault built for gaming alts</a>. Step-by-step sign-up help lives in the
        guides for <a href="/how-to-make-a-roblox-account">Roblox</a>, <a href="/how-to-make-a-fortnite-account">Fortnite</a>,
        and <a href="/how-to-make-a-minecraft-account">Minecraft</a>.
      </p>
    </div>
  </section>
</ToolShell>
