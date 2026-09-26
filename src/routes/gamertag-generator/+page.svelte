<script>
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import UsernameGeneratorTool from '$redesign/components/tools/UsernameGeneratorTool.svelte';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/gamertag-generator');

  const faqs = [
    {
      question: 'How many characters can an Xbox gamertag have?',
      answer:
        'Up to 12, including spaces. If your gamertag is already taken, Xbox adds a number suffix so you can still use it. Some old gamertags are longer because they were made before the 12-character limit.'
    },
    {
      question: 'Can a PSN name start with a number?',
      answer:
        'No. A PlayStation online ID must start with a letter and be 3 to 16 characters long, using letters, numbers, hyphens, and underscores.'
    },
    {
      question: 'Is changing my gamertag free?',
      answer:
        'Your first gamertag change on Xbox is free, and so is your first online ID change on PlayStation. After that, both charge a fee, and the price depends on your region. PlayStation Plus members pay less.'
    },
    {
      question: 'Why does Xbox put numbers after my gamertag?',
      answer:
        'Modern gamertags can be shared. If someone already has the name, Xbox adds a suffix like #1234 to tell you apart. Pick a less common name if you want it without a suffix.'
    },
    {
      question: 'How does the AI gamertag generator work?',
      answer:
        'You describe a vibe, the AI suggests about 20 gamertags, and we drop any that break the rules for your console. On Xbox that means over 12 characters or not starting with a letter.'
    },
    {
      question: 'Are these gamertags available?',
      answer:
        'We cannot check Xbox or PlayStation. Every idea fits the rules for the platform you picked; the console tells you straight away if a name is taken.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Gamertag questions"
  kicker="AI gamertag generator"
  heading="AI gamertag generator for Xbox and PlayStation"
  lede="Describe a vibe for AI gamertag ideas, or grab instant ones. Every idea fits the rules: up to 12 characters on Xbox and 3–16 on PlayStation. Choose your console, add your name if you like, and copy."
>
  <svelte:fragment slot="tool"><UsernameGeneratorTool
      platformIds={['xbox', 'playstation']}
      defaultVibe="sweaty"
      examples={['stealthy shooter', 'chill racing gamer', 'retro arcade legend', 'funny couch co-op']}
    /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>Xbox gamertag rules</h2>
      <ul>
        <li>Up to 12 characters, including spaces.</li>
        <li>Letters, numbers, and single spaces. It must start with a letter.</li>
        <li>If the name is taken, Xbox adds a number suffix instead of turning you away.</li>
        <li>Your first change is free. Later changes cost a fee.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>PlayStation online ID rules</h2>
      <ul>
        <li>3 to 16 characters.</li>
        <li>Letters, numbers, hyphens, and underscores. It must start with a letter.</li>
        <li>Online IDs are unique, so a taken name means picking another one.</li>
        <li>Your first change is free. Later changes cost a fee, with a discount for PlayStation Plus members.</li>
      </ul>
      <p>
        Want the same name on both? Pick PlayStation above, keep it to 12 characters or fewer, and skip the hyphens and
        underscores. Then it fits Xbox too.
      </p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Gamertag ideas that last</h2>
      <ul>
        <li>Two short words beat one long one: easier to read in a lobby and to say on voice chat.</li>
        <li>Leave out your real name, age, and birth year.</li>
        <li>Skip trends that date fast. You may be paying to change it later.</li>
        <li>Try the same name on Discord and Twitch before you commit, so friends can find you everywhere.</li>
      </ul>
      <p>
        Playing Roblox or Fortnite too? The <a href="/username-generator">username generator</a> covers every platform, with
        rules for each one.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Your gamertag is only as safe as the account</h2>
      <p>
        Your Xbox gamertag lives on a Microsoft account, and your PSN ID on a PlayStation account. Both hold your games,
        payment methods, and friends. Use a unique password from the <a href="/password-generator">password generator</a>,
        turn on two-step verification, and keep the recovery details with the login in a
        <a href="/gaming-password-manager">password manager built for gamers</a>.
      </p>
    </div>
  </section>
</ToolShell>
