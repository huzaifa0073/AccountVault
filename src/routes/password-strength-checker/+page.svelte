<script>
  import PasswordStrengthTool from '$redesign/components/tools/PasswordStrengthTool.svelte';
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import { GUESS_RATES, TABLE_CHARSETS, crackTimeTable } from '$lib/free-tools/password.js';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/password-strength-checker');
  const rows = crackTimeTable();

  const faqs = [
    {
      question: 'Is it safe to type my password into this checker?',
      answer:
        'The score is worked out in your browser and nothing you type is sent or saved. The optional leak check sends only the first 5 characters of a SHA-1 hash to Have I Been Pwned, which cannot turn that back into your password. If you would rather not type a real password, test one built the same way.'
    },
    {
      question: 'How accurate is the time to crack?',
      answer:
        'It is an estimate, and it leans cautious. The checker looks for the shortcuts real guessers use — common passwords, words, names, years, keyboard runs, and symbol swaps — and scores the cheapest way to guess your password, not just its length.'
    },
    {
      question: 'Can AI crack my password?',
      answer:
        'AI-trained guessers learn how people build passwords from leaked lists, so they find human patterns sooner. They do not speed up the hardware. A truly random password or a passphrase of random words gives them nothing to learn from.'
    },
    {
      question: 'Why does my password with symbols still score weak?',
      answer:
        'Because the symbols are in predictable places. Summer2024! is a word, a year, and an exclamation mark, and guessers try that shape early. Length and randomness matter far more than adding a symbol at the end.'
    },
    {
      question: 'What does bits of guesswork mean?',
      answer:
        'Each bit doubles the number of guesses needed. 40 bits is about a trillion guesses, which a GPU rig can try in seconds against a weakly hashed leak. 80 bits or more is out of reach for any known attacker.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Password strength questions"
  kicker="Password strength checker"
  heading="How long would it take to crack your password?"
  lede="Type a password to see how fast a real attacker could guess it, which patterns give it away, and whether it has shown up in a data breach."
>
  <svelte:fragment slot="tool"><PasswordStrengthTool /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>How long to crack a password, by length</h2>
      <p>
        Time to try every combination of a <strong>truly random</strong> password at about a trillion guesses a second —
        a multi-GPU rig against a leaked database stored with a fast hash like MD5. Passwords people choose themselves fall
        much faster than this, because guessers try human patterns first.
      </p>
      <div class="tool-table-wrap">
        <table class="tool-table">
          <caption class="sr-only">Time to crack a random password by length and character types</caption>
          <thead>
            <tr>
              <th scope="col">Length</th>
              {#each TABLE_CHARSETS as set}
                <th scope="col">{set.label}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each rows as row}
              <tr>
                <th scope="row">{row.length}</th>
                {#each row.cells as cell}
                  <td>{cell}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p>
        Numbers only never hold up. From 12 characters with mixed types, a random password outlasts any realistic attack,
        and from 16 it is out of reach. Make one with the <a href="/password-generator">password generator</a>.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Can AI crack passwords faster?</h2>
      <p>
        Research tools such as PassGAN train a model on leaked passwords so it learns how people actually build them: a
        name, a year, a capital first letter, a symbol on the end, <code>a</code> swapped for <code>@</code>. The model
        then guesses those shapes first.
      </p>
      <p>
        That does not make the hardware any faster. It makes the guesses smarter, and that hurts human-made passwords
        most. This checker scores your password the same way: it hunts for words, names, years, keyboard runs, and symbol
        swaps, and prices the password by its cheapest weakness rather than its length alone.
      </p>
      <p>
        The defence is simple. A random password or a passphrase of random words has no human pattern for a model to
        learn. Give every account its own, and an AI guesser has nothing to work with.
      </p>
      <p>
        In practice, AI is used far more to trick people into handing passwords over than to crack them. See the
        <a href="/ai-scams-targeting-gamers">AI scams targeting gamers</a>, from deepfake giveaways to cloned voices.
      </p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>The three attack speeds</h2>
      <ul>
        {#each GUESS_RATES as rate}
          <li><strong>{rate.label}.</strong> {rate.detail}</li>
        {/each}
      </ul>
      <p>
        The headline number is the worst case. You cannot see how a site stores your password, and old databases often use
        fast hashes. Assume the worst and a strong password still holds.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>What to do if your password is weak or leaked</h2>
      <ol>
        <li>Change it on every site where you used it, starting with your email.</li>
        <li>Use a different random password for each account. A leak on one site then stays on that site.</li>
        <li>Turn on two-factor authentication. Keep the setup key safe; you can make codes with the <a href="/2fa-code-generator">2FA code generator</a>.</li>
        <li>Save each login with its recovery email and backup codes in a <a href="/gaming-password-manager">password manager for games</a>.</li>
      </ol>
      <p>
        Already locked out? Follow the steps for a <a href="/how-to-recover-a-hacked-epic-games-account">hacked Epic Games account</a>,
        a <a href="/how-to-recover-a-hacked-roblox-account">hacked Roblox account</a>, or a
        <a href="/how-to-recover-a-hacked-discord-account">hacked Discord account</a>.
      </p>
    </div>
  </section>
</ToolShell>
