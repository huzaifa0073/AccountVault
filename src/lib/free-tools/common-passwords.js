/**
 * Passwords and roots that show up at the top of every public leak list.
 * Order is roughly most-common first; position feeds the strength estimate.
 */
export const COMMON_PASSWORDS = Object.freeze(
  `123456 password 123456789 12345678 12345 qwerty 1234567 111111 123123 abc123 password1 1234567890 1234 iloveyou
000000 qwerty123 654321 dragon monkey letmein football baseball sunshine princess admin welcome shadow master superman
michael trustno1 jennifer hunter ashley killer batman charlie freedom whatever starwars pokemon minecraft fortnite
roblox gaming gamer azerty qwertyuiop 1q2w3e4r 1qaz2wsx zaq12wsx asdfgh asdfghjkl zxcvbnm 123qwe qwe123 aa123456
passw0rd password123 admin123 root test guest login secret love hello lovely flower cookie soccer hockey jordan harley
ranger buster thomas tigger robert daniel andrew joshua matthew jessica hannah summer winter pepper ginger cheese
chocolate banana orange purple maggie bailey sophie liverpool chelsea arsenal 666666 888888 121212 112233 159753
987654321 123321 7777777 55555 11111111 00000000 1111 0000 samsung google apple facebook instagram discord steam xbox
playstation nintendo valorant league overwatch callofduty gta gtav zelda mario naruto goku anime yankees lakers mustang
ferrari corvette computer internet spiderman ironman avengers marvel hello123 qwerty1 abc12345 abcd1234 1password
letmein1 welcome1 iloveyou1 monkey123 dragon123 access flower1 babygirl lovers blink182 cowboys hottie loveme angel
jordan23 michelle nicole daniel1 tinkerbell butterfly purple1 football1 baseball1 superman1 batman1 soccer1 qazwsx
asdf1234 zxcv1234 q1w2e3r4 1q2w3e 123abc test123 user password12 pass1234 changeme default ninja legend sniper noob`
    .split(/\s+/)
    .filter(Boolean)
);

/** Extra words attackers try early: names, gaming handles, and slang. */
export const COMMON_WORDS = Object.freeze(
  `ghost reaper viper venom phantom demon devil angel ninja legend sniper killer slayer hunter warrior soldier player
gamer noob pro epic boss king queen prince princess lord god hero zombie vampire wolf tiger lion eagle falcon dragon
shadow storm thunder fire ice dark death blood night star moon sun sky love baby cute sexy crazy happy lucky magic
alex sam chris john mike james david lisa sarah emma olivia liam noah jake josh ryan kevin brian jason justin tyler
kyle adam matt nick tom max ben dan amy anna kate mary jack harry charlie oliver lucas ethan mason logan aiden
steam epic riot rockstar blizzard valve xbox playstation roblox fortnite minecraft valorant apex warzone overwatch
password pass secret login admin user welcome hello money cash bitcoin crypto rich ball soccer football basketball`
    .split(/\s+/)
    .filter(Boolean)
);
