<script>
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import UsernameGeneratorTool from '$redesign/components/tools/UsernameGeneratorTool.svelte';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/minecraft-username-generator');

  const faqs = [
    {
      question: 'Is a Minecraft Java username the same as a Bedrock gamertag?',
      answer:
        'No. Java Edition uses a 3–16 character profile name (letters, numbers, underscore). Bedrock uses your Microsoft / Xbox gamertag, which has different rules. This page generates Java names. For Bedrock, use the Xbox gamertag generator.'
    },
    {
      question: 'How long can a Minecraft username be?',
      answer: 'Java profile names must be 3 to 16 characters. Every idea on this page fits that limit.'
    },
    {
      question: 'How do I change my Minecraft username?',
      answer:
        'Sign in at minecraft.net with the Microsoft account that owns Java Edition and open your profile. Minecraft lets you change a Java name, with a cooldown between changes — confirm the current wait on that page. Bedrock names change with your Xbox gamertag.'
    },
    {
      question: 'Are these Minecraft usernames available?',
      answer:
        'We cannot see Mojang’s list of taken names. Every idea fits Java’s 3–16 character rules; Minecraft tells you if one is taken when you save it. Turn on Add numbers or tap More names.'
    },
    {
      question: 'Is there an AI Minecraft username generator?',
      answer:
        'This is one. Describe a vibe, like “survival hermit” or “redstone goblin”, and press Generate with AI. Names longer than 16 characters or with spaces never show up. It is free and does not ask for your Minecraft login.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Minecraft username questions"
  kicker="Minecraft username generator"
  heading="Minecraft username generator"
  lede="Describe a vibe for AI Java Edition names, or grab instant ones. Every name is 3–16 letters, numbers, and underscores. Bedrock uses a Microsoft gamertag instead — that is a different generator."
>
  <svelte:fragment slot="tool"><UsernameGeneratorTool
      platformIds={['minecraft']}
      defaultVibe="fantasy"
      examples={['survival hermit', 'redstone goblin', 'cozy cottage builder', 'nether explorer']}
    /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>Minecraft Java username rules</h2>
      <ul>
        <li>3 to 16 characters.</li>
        <li>Letters (A–Z), numbers, and underscores only. No spaces or periods.</li>
        <li>Names are unique on Java Edition.</li>
        <li>You change the name from your Microsoft account on minecraft.net, not inside a world.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Java name vs Bedrock gamertag</h2>
      <p>
        <strong>Java Edition</strong> is the profile name this generator follows: 3–16 characters, letters, numbers,
        underscore. That is what servers, Realms (Java), and most PC players mean by “Minecraft username.”
      </p>
      <p>
        <strong>Bedrock Edition</strong> (Windows, consoles, mobile) signs in with a Microsoft account and shows an Xbox
        gamertag. Those names follow Xbox rules (up to 12 characters, can include spaces). Use the
        <a href="/gamertag-generator">Xbox gamertag generator</a> for Bedrock, not this page.
      </p>
      <p>
        Playing both? You can pick a Java name that also fits Xbox (12 characters or fewer, starts with a letter, no
        extra underscores) if you want one public name. The accounts are still separate.
      </p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Names that work on a server list</h2>
      <ul>
        <li>Easy to type in chat. Underscores are fine; a pile of them is not.</li>
        <li>Leave out your real name and birth year. Anvils and signs are public.</li>
        <li>If you also stream or play Discord, try the same idea in the
          <a href="/discord-username-generator">Discord username generator</a> before you lock it in.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Protect the Microsoft account behind the name</h2>
      <p>
        A Java username hangs off a Microsoft account that also holds Minecraft purchases, Realms, and often Xbox.
        Use a unique password, turn on two-step verification, and keep recovery codes with the login.
      </p>
      <p>
        New here? See <a href="/how-to-make-a-minecraft-account">how to make a Minecraft account</a>. Locked out?
        Start with <a href="/how-to-recover-a-hacked-minecraft-account">how to recover a hacked Minecraft account</a>.
        Store the Microsoft login, Java name, and backup codes in a
        <a href="/gaming-password-manager">gaming password manager</a>.
      </p>
    </div>
  </section>
</ToolShell>
