<script>
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import UsernameGeneratorTool from '$redesign/components/tools/UsernameGeneratorTool.svelte';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/fortnite-name-generator');

  const faqs = [
    {
      question: 'How often can I change my Fortnite name?',
      answer:
        'Once every two weeks. Your Fortnite name is your Epic Games display name, and you change it in Account Settings on epicgames.com. A lock icon next to it means your last change was less than two weeks ago.'
    },
    {
      question: 'How long can a Fortnite name be?',
      answer: 'Epic display names must be between 3 and 16 characters. Every idea on this page fits that limit.'
    },
    {
      question: 'What makes a Fortnite name sweaty?',
      answer:
        'Short, sharp words with a competitive edge — Ghost, Viper, Nyx, Clutch — often with a tag like TTV or a couple of numbers. Pick Sweaty / competitive above for that style, or Funny if you would rather not be taken seriously.'
    },
    {
      question: 'Why do console players see a different name?',
      answer:
        'On consoles, Fortnite can show your PlayStation or Xbox name instead of your Epic display name. If you want one name everywhere, use the same idea on your console account too.'
    },
    {
      question: 'Is there an AI Fortnite name generator?',
      answer:
        'This is one. Describe the vibe, like “cracked sniper” or “funny default skin”, and press Generate with AI. Names that break Epic’s 3–16 character rule never show up.'
    },
    {
      question: 'Are these Fortnite names available?',
      answer:
        'We cannot check Epic’s list of taken names. Each idea fits the rules; Epic tells you if one is taken when you save it. Turn on Add numbers to improve your odds.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Fortnite name questions"
  kicker="Fortnite name generator"
  heading="Fortnite name generator"
  lede="Describe a vibe and get sweaty, funny, or clean Fortnite names from AI, or grab instant ideas. Every name fits Epic’s display name rules. Add your name or tag and copy the one you like."
>
  <svelte:fragment slot="tool"><UsernameGeneratorTool
      platformIds={['fortnite']}
      defaultVibe="sweaty"
      examples={['sweaty box fighter', 'cracked sniper', 'funny default skin', 'clean one-word name']}
    /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>Fortnite name rules</h2>
      <ul>
        <li>Your Fortnite name is your Epic Games display name.</li>
        <li>It must be 3 to 16 characters long.</li>
        <li>Letters, numbers, and a few separators such as dashes, underscores, and periods work well.</li>
        <li>It must follow Epic’s community rules and cannot already belong to another player.</li>
        <li>You can change it once every two weeks.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>How to change your Fortnite name</h2>
      <ol>
        <li>Sign in at epicgames.com and open Account Settings.</li>
        <li>In the Display Name box, type the new name.</li>
        <li>Confirm the change. Epic checks that the name is free and follows its rules.</li>
      </ol>
      <p>If the edit button is locked, you changed it in the last two weeks. Hover the info icon to see when you can change it again.</p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Sweaty, funny, or clean?</h2>
      <p>
        <strong>Sweaty</strong> names are short and sharp, and they tell a lobby you came to win. <strong>Funny</strong> names
        like SoggyWaffle get a laugh in the kill feed and are less likely to be taken. <strong>Clean</strong> short names work
        well if you ever stream or make videos, because they fit on a thumbnail.
      </p>
      <p>
        Whatever you pick, keep your real name and birth year out of it. Names with personal details make phishing messages
        more convincing.
      </p>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Protect the Epic account behind the name</h2>
      <p>
        Skins, V-Bucks, and your name all live on one Epic Games account. Turn on two-factor authentication, use a unique
        password, and never type your login into a “free V-Bucks” site.
      </p>
      <p>
        New here? See <a href="/how-to-make-a-fortnite-account">how to make a Fortnite account</a> and the
        <a href="/fortnite-new-season-account-checklist">new season account checklist</a>. Locked out? Go to
        <a href="/how-to-recover-a-hacked-epic-games-account">how to recover a hacked Epic Games account</a>.
      </p>
    </div>
  </section>
</ToolShell>
