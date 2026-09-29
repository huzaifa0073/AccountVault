<script>
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import UsernameGeneratorTool from '$redesign/components/tools/UsernameGeneratorTool.svelte';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/roblox-username-generator');

  const faqs = [
    {
      question: 'How much does it cost to change a Roblox username?',
      answer:
        'Changing your @username costs 1,000 Robux each time. Your display name is separate: you can change it for free once every 7 days. Pick a username you like before you spend the Robux.'
    },
    {
      question: 'Can a Roblox username have two underscores or a space?',
      answer:
        'No. Roblox usernames allow letters, numbers, and at most one underscore, which cannot be the first or last character. Spaces are not allowed.'
    },
    {
      question: 'How do I find a short Roblox username that is not taken?',
      answer:
        'Turn on Short names. Real 4- and 5-letter words were claimed years ago, so the generator builds made-up words that are much more likely to be free. Try them in the Roblox sign-up form or the username change screen.'
    },
    {
      question: 'Are these Roblox usernames available?',
      answer:
        'We cannot see Roblox’s list of taken names. Every idea fits Roblox’s rules; Roblox tells you straight away if one is taken. Tap More names for a fresh batch.'
    },
    {
      question: 'Can AI make Roblox usernames?',
      answer:
        'Yes. Describe a vibe and press Generate with AI. The AI suggests names, and we keep only the ones that fit Roblox’s rules: 3–20 characters, letters and numbers, one underscore at most. It is free, needs no signup, and never asks for your Roblox login.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Roblox username questions"
  kicker="Roblox username generator"
  heading="Roblox username generator"
  lede="Describe a vibe for AI ideas, or grab instant ones. Every name fits Roblox’s rules: 3–20 characters, letters and numbers, and no more than one underscore. Try aesthetic, funny, sweaty, or short 4–6 letter names."
>
  <svelte:fragment slot="tool"><UsernameGeneratorTool
      platformIds={['roblox']}
      defaultVibe="cute"
      examples={['aesthetic cloud angel', 'obby speedrunner', 'cute strawberry cat', 'rare 5 letter name']}
    /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>Roblox username rules</h2>
      <ul>
        <li>Between 3 and 20 characters.</li>
        <li>Letters (A–Z) and numbers (0–9) only, plus one underscore at most.</li>
        <li>The underscore cannot be the first or last character.</li>
        <li>Usernames are not case-sensitive: <code>CozyBunny</code> and <code>cozybunny</code> are the same name.</li>
        <li>Names must follow Roblox’s Community Standards, and filtered words are blocked.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Username vs display name</h2>
      <p>
        Your <strong>username</strong> is your unique @handle and the name you sign in with. Changing it costs 1,000 Robux.
        Your <strong>display name</strong> is what most players see in experiences. It does not have to be unique and you can
        change it for free once every 7 days.
      </p>
      <p>
        So spend your effort on the username. Pick something you will still like in a year, and use the display name for
        seasonal jokes.
      </p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Short Roblox usernames (4–6 letters)</h2>
      <p>
        Short names are the most wanted and the most taken. Almost every real 3- and 4-letter word is gone. Turn on
        <strong>Short names</strong> to get pronounceable made-up words like the ones rare-name hunters look for; your odds of
        finding a free one are much better than with dictionary words.
      </p>
      <p>Adding a single underscore or number to a short name is another way to get close to the name you want.</p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Keep the Roblox account behind the name safe</h2>
      <p>
        Nobody can give you free Robux for your password. Anyone who asks, in a game, a DM, or a “generator” site, is trying to
        take the account. Turn on 2-Step Verification, use a password you do not use anywhere else, and add an email you can
        still open.
      </p>
      <p>
        Setting up a new account? Follow <a href="/how-to-make-a-roblox-account">how to make a Roblox account</a>. Lost one?
        Start with <a href="/how-to-recover-a-hacked-roblox-account">how to recover a hacked Roblox account</a>.
      </p>
    </div>
  </section>
</ToolShell>
