<script>
  import ToolShell from '$redesign/components/tools/ToolShell.svelte';
  import UsernameGeneratorTool from '$redesign/components/tools/UsernameGeneratorTool.svelte';
  import { toolPage } from '$lib/free-tools/tool-pages.js';

  const page = toolPage('/discord-username-generator');

  const faqs = [
    {
      question: 'What is a Discord username vs a display name?',
      answer:
        'Your username is the unique handle friends add you with — lowercase, 2–32 characters, no spaces. Your display name is what most people see in servers. It can have capitals, spaces, and emoji, and it does not have to be unique.'
    },
    {
      question: 'Can a Discord username have capitals or a #0000 tag?',
      answer:
        'No. Discord retired the old name#0000 discriminator. Unique usernames are lowercase letters, numbers, underscores, and periods only. Capitals belong on the display name, not the handle.'
    },
    {
      question: 'How do I change my Discord username?',
      answer:
        'Open User Settings → Account and edit Username. Discord tells you immediately if the handle is taken. Display names are changed in the same place and are separate.'
    },
    {
      question: 'Are these Discord usernames available?',
      answer:
        'We cannot see Discord’s list of taken handles. Every idea already fits the 2–32 character rules; Discord tells you if one is taken when you save it. Turn on Add numbers or tap More names.'
    },
    {
      question: 'Is there an AI Discord username generator?',
      answer:
        'This is one. Describe a vibe and press Generate with AI. Names that use capitals, spaces, or two periods in a row never show up. It is free and does not ask for your Discord login.'
    }
  ];
</script>

<ToolShell
  {page}
  {faqs}
  faqHeading="Discord username questions"
  kicker="Discord username generator"
  heading="Discord username generator"
  lede="Describe a vibe for AI Discord handles, or grab instant ones. Every name is a unique username: 2–32 lowercase letters, numbers, underscores, and periods — not a display name."
>
  <svelte:fragment slot="tool"><UsernameGeneratorTool
      platformIds={['discord']}
      defaultVibe="cute"
      examples={['cozy frog', 'late night gamer', 'chaotic gremlin', 'soft aesthetic']}
    /></svelte:fragment>

  <section class="tool-section">
    <div>
      <h2>Discord unique username rules</h2>
      <ul>
        <li>2 to 32 characters.</li>
        <li>Lowercase letters (a–z), numbers, underscores, and periods only.</li>
        <li>No two periods in a row, and a period cannot be the first or last character.</li>
        <li>Handles are unique across Discord. Display names are not.</li>
        <li>Restricted words such as discord, everyone, and here are blocked.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Username vs display name</h2>
      <p>
        Your <strong>username</strong> is the unique handle people type to add you. Changing it is free in User Settings.
        Your <strong>display name</strong> is what shows in most servers. It can use capitals, spaces, and emoji, and
        someone else can use the same one.
      </p>
      <p>
        Spend the effort on the username. Pick something you will still answer to in a year, and use the display name
        for seasonal jokes. Friends looking for you need the handle, not the nickname.
      </p>
    </div>
  </section>

  <section class="tool-section">
    <div>
      <h2>Handles that are easy to share</h2>
      <ul>
        <li>Short and pronounceable beats a long string of dots. People will type this in voice chat.</li>
        <li>Leave out your real name, birth year, and school. Those make phishing DMs more convincing.</li>
        <li>Try the same idea on <a href="/fortnite-name-generator">Fortnite</a> and
          <a href="/gamertag-generator">Xbox / PSN</a> before you commit, so one name works everywhere.</li>
      </ul>
    </div>
  </section>

  <section class="tool-section alt">
    <div>
      <h2>Protect the Discord account behind the name</h2>
      <p>
        A unique handle is worthless if the account is gone. Use a password you do not reuse, turn on Discord’s
        authenticator 2FA — not SMS as the only factor — and keep backup codes somewhere you will find them.
      </p>
      <p>
        Save the username, password, 2FA key, and recovery email on one card in a
        <a href="/gaming-password-manager">gaming password manager</a>. Locked out or hacked? Start with
        <a href="/how-to-recover-a-hacked-discord-account">how to recover a hacked Discord account</a>.
      </p>
    </div>
  </section>
</ToolShell>
