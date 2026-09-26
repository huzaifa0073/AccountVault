<script>
  import PasswordGeneratorTool from '$redesign/components/tools/PasswordGeneratorTool.svelte';
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import { TABLE_CHARSETS, crackTimeTable } from '$lib/free-tools/password.js';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/password-generator');
  const lengths = [8, 12, 16, 20];
  const allSets = TABLE_CHARSETS.findIndex((set) => set.id === 'all');
  const alnum = TABLE_CHARSETS.findIndex((set) => set.id === 'alnum');
  const rows = crackTimeTable().filter((row) => lengths.includes(row.length));

  const faqs = [
    {
      question: 'Is this password generator safe to use?',
      answer:
        'Yes. Passwords are made in your browser with the Web Crypto secure random generator, the same kind password managers use. Nothing is sent to LoginScout, logged, or saved. Close the tab and the password is gone unless you copied it.'
    },
    {
      question: 'How long should a password be?',
      answer:
        'Use at least 16 random characters for accounts you care about, or a passphrase of five or more random words. 12 characters is the minimum worth using. Only go shorter when a site caps the length.'
    },
    {
      question: 'Is a passphrase better than a random password?',
      answer:
        'Both are strong when they are random. A random 16-character password packs more strength into fewer characters. A five-word passphrase is easier to type on a console or phone. Pick the one you will actually use, and never reuse it.'
    },
    {
      question: 'Can I use these passwords for Steam, Epic, Roblox, or Riot?',
      answer:
        'Yes. The symbols here are ones most sign-up forms accept. If a site rejects a symbol, untick Symbols and raise the length, or switch to a passphrase.'
    },
    {
      question: 'Should I use an AI chatbot to make my password?',
      answer:
        'No. Chatbots predict likely text, which is the opposite of what a password needs, and your chat history may keep a copy. Use a generator built on a secure random source, like this one.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Password generator questions"
  kicker="Free password generator"
  heading="Strong password generator"
  lede="Make a random password or an easy-to-type passphrase in one click. Pick 12, 16, or 20 characters, copy it, and save it where you will find it again."
>
  <svelte:fragment slot="tool"><PasswordGeneratorTool /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>12, 16, or 20 characters: which length?</h2>
      <p>
        Every extra character multiplies the work for an attacker. The table shows how long it would take to try every
        combination of a truly random password on a rig making about a trillion guesses a second against a leaked,
        weakly hashed database. That is the worst case, and it is why short passwords fail.
      </p>
      <div class="tool-table-wrap">
        <table class="tool-table">
          <caption class="sr-only">Time to try every random password by length</caption>
          <thead>
            <tr>
              <th scope="col">Length</th>
              <th scope="col">Letters and numbers</th>
              <th scope="col">Letters, numbers, and symbols</th>
            </tr>
          </thead>
          <tbody>
            {#each rows as row}
              <tr>
                <th scope="row">{row.length} characters</th>
                <td>{row.cells[alnum]}</td>
                <td>{row.cells[allSets]}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p>
        For accounts you care about, 16 random characters is the sweet spot. 20 or more costs you nothing when a password
        manager fills it in. See the full chart and test a password you already use on the
        <a href="/password-strength-checker">password strength checker</a>.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Password or passphrase?</h2>
      <p>
        A <strong>password</strong> like <code>q7#Vt!2mLz9@Rw4e</code> is the strongest per character. Use it anywhere a
        password manager or browser will type it for you.
      </p>
      <p>
        A <strong>passphrase</strong> like <code>Maple-Otter-Crisp7-Lantern-Harbor</code> is easier to type on a
        controller, a TV keyboard, or a phone. Five random words from this generator’s list of about 2,000 words give
        roughly the strength of a random 10-character password with symbols. Use six words for your email or anything
        tied to money.
      </p>
      <p>The words must be random. A phrase you picked yourself, a lyric, or a quote is much easier to guess.</p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Should you use an AI password generator?</h2>
      <p>
        “AI password generator” is a popular search, but a language model is the wrong tool for this job. Chatbots are
        built to produce likely text. A good password has to be unlikely: every character picked by a secure random
        source with no pattern to learn.
      </p>
      <ul>
        <li>Chatbots tend to repeat the same shapes of password, which makes them easier to guess.</li>
        <li>The password may be saved in your chat history, on someone else’s server.</li>
        <li>You cannot check how “random” the answer really was.</li>
      </ul>
      <p>
        This generator uses your browser’s cryptographic random generator and runs entirely on your device. Save AI for the
        fun part: the <a href="/username-generator">AI username generator</a> is great at names, and names are public anyway.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Gaming accounts need more than a strong password</h2>
      <p>
        Most stolen Steam, Epic, and Roblox accounts are not cracked. They are phished or logged into with a password
        reused from another leak. A unique password stops the second problem. Two-factor authentication stops most of
        the first.
      </p>
      <ol>
        <li>Give every game account its own random password. Never reuse your email password.</li>
        <li>Turn on 2FA for every account that offers it. Keep the setup key somewhere safe, like the <a href="/authenticator">vault authenticator</a>.</li>
        <li>Save the login, the recovery email, and the backup codes together so you can get back in later.</li>
      </ol>
      <p>
        That last step is what LoginScout is for. See how a <a href="/gaming-password-manager">gaming password manager</a> keeps
        alts and mains apart, or what to do if it is already too late:
        <a href="/how-to-recover-a-hacked-steam-account">recover a hacked Steam account</a>.
      </p>
    </div>
  </section>
</ToolShell>
