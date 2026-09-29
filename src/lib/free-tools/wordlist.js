/**
 * Plain, easy-to-type words for passphrases. Duplicates are removed at load,
 * and passphrase strength is computed from the real list size, so adding or
 * removing words never overstates entropy.
 */
const RAW = `
ant ape bat bear beaver bee bison boar bull camel cat cobra cod colt cow crab crane crow deer dingo dog dove duck
eagle eel elk emu falcon ferret finch fox frog gecko goat goose gull hare hawk heron horse hound ibis iguana jackal
jaguar koala lamb lark lemur lion lizard llama lobster lynx macaw mole moose moth mouse mule newt otter owl ox panda
parrot pony puffin puma python quail rabbit raven robin salmon seal shark sheep shrimp skunk sloth snail snake sparrow
spider squid stork swan tiger toad trout tuna turkey turtle viper walrus wasp whale wolf wombat yak zebra badger beetle
bunny kitten puppy pigeon rhino hippo orca gopher hamster weasel marten coyote bobcat cougar oyster clam mantis cricket
hornet possum raccoon magpie condor osprey pelican penguin toucan walleye marlin minnow tadpole
apple apricot bagel banana basil bean berry biscuit bread broth butter cake candy carrot cashew celery cereal cheese
cherry chili cocoa coconut cookie corn cracker cream cumin curry donut dumpling fig garlic ginger grape gravy honey jam
jelly kale kiwi lemon lentil lettuce lime mango maple melon mint muffin mustard noodle nutmeg oat olive onion orange
pancake papaya pasta peach peanut pear pepper pickle pie plum popcorn potato pretzel pudding pumpkin radish raisin rice
salad salsa sauce soup spinach sugar sushi taco toast tomato turnip vanilla waffle walnut yogurt bacon omelet pizza
burrito nacho cupcake brownie fudge caramel toffee sesame tofu bran barley wheat quinoa oatmeal sorbet scone crepe
falafel hummus kebab ravioli risotto tortilla wasabi paprika saffron thyme sage parsley clove cinnamon almond pecan
hazel chestnut pistachio avocado guava lychee nectar cider soda cola latte mocha espresso
acorn amber arctic autumn bamboo bay beach birch blossom bloom boulder branch breeze brook bush canyon cedar cliff cloud
clover coast comet coral cove creek crystal daisy dawn delta desert dew dune dusk earth eclipse ember fern field fjord
flame flower fog forest frost galaxy garden geyser glacier glade grass grove gust harbor hail haze heath hill horizon
iceberg island ivy jungle lagoon lake lava leaf lily lotus magma marsh meadow mesa mist moon moss mountain nebula oak
oasis ocean orbit orchid pebble petal pine planet plateau pond poppy prairie rain rainbow reef ridge river rock rose
sand savanna sea shore sky slope snow soil spring spruce star stone storm stream summer summit sun sunset swamp thorn
thunder tide timber trail tree tulip tundra valley violet volcano water wave willow wind winter woods aurora cosmos
meteor quasar pulsar vapor drizzle monsoon cyclone tornado blizzard avalanche crater cavern grotto lichen sapling
thistle heather jasmine magnolia orchard vineyard marigold sunflower dandelion bluebell cactus palm redwood sequoia
aspen alder elm hemlock juniper laurel poplar sycamore yew
anchor anvil arrow axe badge bag ball balloon banner barrel basket beacon bell belt bench bicycle blanket boat bolt
book boot bottle bowl box bracelet brick bridge broom brush bucket button cabin cable camera candle canoe canvas cape
car card carpet castle chair chalk chest clock coin compass cord crown cup curtain cushion desk diamond dice door drum
easel engine fan feather fence flag flute fork frame gate gear gem glove goblet guitar hammer hat helmet hinge hook
horn jacket jar jewel kettle key kite ladder lamp lantern lens lever lock locket magnet map marble mask medal mirror
mitten motor mug nail needle net notebook oar paddle paint pan paper pearl pen pencil piano pillow pipe plate pocket
pot pulley puzzle quilt radio rail ribbon ring robot rocket rope ruler sail saddle satchel scarf scissors screen shield
shirt shovel sled sock sofa spoon statue stool sword table tablet teapot tent thimble ticket torch towel tower toy
tractor trophy trumpet tunnel umbrella vase violin wagon wallet whistle window wrench yacht zipper harp banjo cello
tuba oboe bugle gong cymbal rattle
airport alley arcade attic avenue bakery balcony barn bazaar cafe campus carnival cellar chapel circus city college
cottage court dock depot diner factory farm ferry fort gallery garage hotel kitchen library lobby market museum office
palace park patio pier plaza porch port school stadium station studio subway temple theater village workshop zoo
agile ample ancient bold brave bright brisk calm candid cheery civic clever cozy crisp curly dapper daring eager early
epic fancy fast fierce fluffy fond fresh frosty fuzzy gentle giant glad golden grand happy hardy hazy humble icy jolly
keen kind lively lucky lunar mellow merry mighty misty modern noble polite proud quick quiet rapid rare rustic shiny
silent silky simple sleek smooth snowy solar solid sturdy sunny super swift tidy tiny tough tranquil vivid warm wild
wise witty young zesty zippy blue green red yellow purple silver bronze copper crimson indigo scarlet teal navy ivory
ruby sapphire emerald jade onyx opal topaz cobalt
bake bounce build carry catch chase climb dance dash dive draw dream drift float fly glide glow hike hop hum jump
juggle knit laugh leap march mix plant play race read ride roam row run sing skate ski sketch slide smile spin splash
sprint swim swing talk travel twirl wander wink write yodel zoom
acrobat actor admiral artist athlete author baker banker barber captain chef chemist coach cowboy dancer dentist doctor
drummer farmer gardener guide hermit hero jester judge knight mayor miner monk nurse painter pilot pirate poet potter
prince ranger sailor scout sheriff singer tailor teacher wizard writer viking ninja samurai nomad pioneer
archery arena badminton bowling boxing chess curling cycling darts diving fencing golf gymnast hurdle javelin judo
karate kayak lacrosse marathon polo relay rodeo rowing rugby skiing sledding snooker softball squash surfing tennis
trampoline volley wrestling yoga goalie referee umpire podium dugout bullpen racket puck jersey dribble tackle sprinter
jogger hiker climber skater surfer diver rower golfer bowler catcher pitcher batter keeper striker winger rookie veteran
champion finalist medalist
accordion anthem ballad bass beat blues bongo bravo cadence carol chorus chord concert conductor disco duet encore
fiddle folk jazz jingle lullaby lyric maestro melody metronome opera orchestra organ piccolo polka quartet rhythm rumba
samba sonata soprano symphony tango tempo tenor trio ukulele verse waltz xylophone harmony tune choir mandolin bagpipe
kazoo maraca tambourine triangle clarinet saxophone trombone keyboard amplifier speaker vinyl cassette playlist remix
asteroid astronaut atom beaker biology capsule carbon cell chemistry circuit dwarf electron element energy equator
fossil fusion gamma gravity helium hydrogen laser launch matter micro molecule neutron nucleus oxygen particle photon
physics plasma polar prism probe proton radar rover satellite shuttle signal spectrum sphere telescope theory vacuum
velocity vortex zenith zodiac module orbiter gadget gizmo widget pixel byte binary cipher code data digital laptop modem
network server router sensor battery charger console controller joystick headset monitor printer scanner antenna drone
apron bandana beanie beret blazer blouse bonnet bowtie cardigan cloak coat collar denim dress fedora fleece gown hoodie
jeans kimono leggings loafer mitt necktie overalls pajamas parka poncho robe sandal sash shawl slipper sneaker sombrero
sweater tiara tunic turban tuxedo uniform vest visor wig wristband earmuffs raincoat trousers shorts skirt
ambulance airplane barge bike blimp bulldozer bus buggy cab caravan carriage chariot coupe cruiser dinghy glider gondola
helicopter hovercraft jeep jet limo minivan moped raft rickshaw schooner scooter sedan skateboard sleigh snowmobile
steamer submarine taxi tank tram trolley truck tugboat unicycle van zeppelin catamaran freighter tanker trailer pickup
roadster locomotive caboose monorail
bathtub bed blender bookcase cabinet ceiling closet couch counter cradle cupboard dishwasher doorbell drawer dresser
dryer faucet fireplace freezer fridge furnace hallway hammock heater jug ladle laundry mattress microwave mop napkin
oven pantry plunger rug shelf shower sink skillet spatula sponge staircase stove teacup toaster tray washer whisk bin
cork crate envelope eraser folder glue marker paperclip postcard sticker stapler tape thumbtack crayon globe backpack
binder calendar clipboard highlighter journal keychain magazine newspaper novel poster scrapbook
archipelago atoll basin bayou bluff butte cascade channel continent dale estuary falls foothill gorge gulf highland
hollow inlet isle isthmus knoll ledge lowland moor oxbow peak peninsula pass rapids ravine shoal sound steppe strait
terrace trench upland vale waterfall wetland
centaur cyclops elf fairy genie gnome goblin griffin hydra kraken leprechaun mermaid minotaur nymph ogre pegasus phoenix
pixie sphinx sprite titan troll unicorn yeti golem wyvern basilisk chimera siren oracle rune amulet potion scroll spell
wand cauldron talisman relic quest realm kingdom empire dynasty saga fable myth riddle treasure voyage journey odyssey
expedition adventure
morning noon evening midnight today tomorrow weekend holiday festival parade picnic party birthday wedding reunion
season century decade minute moment second hour week month year harvest sunrise twilight daybreak nightfall deadline
schedule agenda
beige charcoal cyan fuchsia gold gray khaki lavender lilac magenta maroon mauve ochre pink rust sepia tan turquoise
umber white black brown auburn platinum pewter chrome granite quartz slate basalt clay cotton felt flannel lace leather
linen nylon satin silk suede tweed velvet wool burlap cardboard glass iron steel tin zinc nickel titanium graphite
porcelain ceramic wicker rattan
able active airy alert amazing amused awake balmy basic blazing blissful bouncy breezy bubbly busy careful casual
cheerful chilly chunky classic cloudy colorful comfy cosmic crafty creamy crunchy cuddly dainty dazzling decent dizzy
dreamy dusty easy elegant electric endless famous fearless festive fine flashy fluent focused frank friendly frozen
funky glossy glowing graceful grassy grateful groovy handy hearty helpful heroic honest hopeful hungry jazzy jumbo juicy
kindly lanky lazy light little lofty loyal majestic mega mild mini minty mossy nifty nimble nutty orderly peppy perky
plucky plush polished posh prime pure quaint quirky radiant ready regal robust rosy royal rugged salty sandy savvy
scenic serene sharp silly snappy snug soft sparkly speedy spicy spiffy spotless stellar sticky stormy striped sugary
superb sweet tangy tender thrifty toasty trendy trusty upbeat urban useful valiant velvety vibrant vintage virtual wavy
wealthy windy wiry wooden woolly yummy zany zealous
adapt admire advise agree allow answer arrange arrive ask attach bargain blink boast borrow brew bundle calculate camp
carve celebrate cheer chew chop clap collect compose cook count crawl create cruise cycle decide deliver design discover
doodle explore fetch fix fold gallop gather giggle grow guess help hover hug imagine invent jog kick knock learn listen
measure mend nap nod notice observe organize pack pedal pitch polish pounce practice prance print quack question relax
rescue rest rhyme roar rumble scoop scribble search shine shuffle sip skip snooze soar sparkle sprout squeak stack stir
stretch stroll study surf sway tap taste thrive tickle tinker toss trace trek tumble unpack visit wade weave whirl
whisper wiggle wobble yawn yell zigzag
acre advice album alarm angle apology applause area army art aspect atlas award band bank base beam bingo blade block
board bonus border bounty brand bubble budget canal cannon capital carton cartoon catalog cattle census center chance
chapter charm chart check choice cinema circle citizen clue cluster cobweb column comic comma contest copy corner
costume council coupon course cousin credit crew crowd crumb cube current debate degree detail dialog diary diet digit
dinner direction dish distance domain domino dot draft drama drill echo edge effect effort elbow emblem episode essay
event example exhibit exit fabric fact fashion favor feast feature fiber figure film filter finger fitness flash fleet
flight flock focus formula fortune forum fountain fraction friend fruit fuel gallon game gap gesture gift glance glimpse
glory goal grade grain graph gravel group habit handle headline height hobby honor humor idea image impact inch index
input insect item jigsaw job joke joy kernel label language layer lesson letter level limit line link liquid list logic
loop lunch machine mammal manner margin marvel maze meal memory menu message metal method mile mission model mood motion
motto muscle mystery nation nature notion number object offer opinion option order outfit oval owner package page pair
panel parcel parent pattern pause payment penny period permit person phrase picture piece plan plank player pledge plot
poem point portion powder praise prize problem process product profit program project promise proof prop public pulse
quarter quiz quota quote rally range rank ratio reason recipe record region remedy report result review reward route
routine rumor safety sample scale scene scheme science score script sector sentence series session shape share sheet
shelter skill slogan snack solution source space speech speed spirit spot square stage stamp standard status step story
strategy stripe style subject success summary supply surface symbol system talent target task team theme thought thread
token topic total tour trade traffic trick trip triumph type unit update value venture version video view vision voice
volume wealth website wonder word world yard zone
`;

export const PASSPHRASE_WORDS = Object.freeze([...new Set(RAW.split(/\s+/).filter(Boolean))]);
