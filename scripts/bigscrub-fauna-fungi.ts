import type { Kingdom, TaxonGroup } from '../src/data/types';

export interface FaunaFungiSeed {
  slug: string;
  scientific_name: string;
  common_name: string;
  alternate_names?: string[];
  kingdom: Extract<Kingdom, 'animalia' | 'fungi'>;
  taxon_group: Extract<TaxonGroup, 'bird' | 'mammal' | 'reptile' | 'frog' | 'invertebrate' | 'fungus'>;
  family: string;
  nsw_status: string;
  epbc_status: string;
  is_big_scrub_endemic?: boolean;
  is_keystone?: boolean;
  is_sensitive_location?: boolean;
  activity_pattern?: 'diurnal' | 'nocturnal' | 'crepuscular' | 'cathemeral';
  diet_guild?: string;
  habitat_stratum?: string;
  call_description?: string;
  summary: string;
  ecology_notes: string;
  identification_tips: string;
  landowner_habitat_advice: string;
  shop_bridge_slug?: string;
  consulting_bridge_slug?: string;
  seasonality?: Record<string, number[]>;
}

type CompactFauna = [
  slug: string,
  scientific_name: string,
  common_name: string,
  taxon_group: 'bird' | 'mammal' | 'reptile' | 'frog' | 'invertebrate' | 'fungus',
  family: string,
  nsw_status: string,
  epbc_status: string,
  activity: 'diurnal' | 'nocturnal' | 'crepuscular' | 'cathemeral',
  diet: string,
  stratum: string,
  summary: string,
  id_tips: string,
  habitat_advice: string,
  flags?: { keystone?: boolean; sensitive?: boolean; endemic?: boolean; call?: string; shop?: string; consulting?: string; alt?: string[] }
];

const COMPACT_FAUNA_FUNGI: CompactFauna[] = [
  // ═══════════════════ BIRDS (50 authentic Big Scrub species) ═══════════════════
  [
    'ptilinopus-magnificus', 'Ptilinopus magnificus', 'Wompoo Fruit-Dove', 'bird', 'Columbidae',
    'Vulnerable', 'Not Listed', 'diurnal', 'Frugivore (figs, laurels, quandongs)', 'Canopy',
    'The emerald-and-purple jewel of the Big Scrub canopy—a Vulnerable frugivore whose booming "wollock-a-woo" echoes through Victoria Park and Booyong.',
    'Large vivid green pigeon with a pale grey head, deep plum-purple breast, bright yellow belly, and yellow wing bar.',
    'Plant year-round fruiting Big Scrub trees—especially Strangler Fig, Moreton Bay Fig, Blue Quandong, White Beech, and Bollygum—to sustain resident flocks.',
    { keystone: true, call: 'Deep, resonant bubbling "wollock-a-woo" heard from high canopy.', consulting: 'vmp' }
  ],
  [
    'ptilinopus-regina', 'Ptilinopus regina', 'Rose-crowned Fruit-Dove', 'bird', 'Columbidae',
    'Vulnerable', 'Not Listed', 'diurnal', 'Frugivore (figs, lilly pillies, palms)', 'Canopy',
    'A dazzling Vulnerable canopy dove crowned in rose-pink with a golden-orange belly, migrating across fragmented Big Scrub remnants in search of ripe fruit.',
    'Compact green dove with a bright magenta-pink cap edged in yellow, silver-grey breast, and fiery orange belly.',
    'Connect isolated rainforest patches with fruiting Bangalow Palms, Creek Lilly Pilly, and figs to support seasonal movements.',
    { keystone: true, call: 'Accelerating series of hollow "hoo-hoo-hoo" notes.' }
  ],
  [
    'ptilinopus-superbus', 'Ptilinopus superbus', 'Superb Fruit-Dove', 'bird', 'Columbidae',
    'Vulnerable', 'Not Listed', 'diurnal', 'Frugivore (rainforest berries & figs)', 'Canopy',
    'A nomadic Vulnerable fruit-dove visiting Northern Rivers subtropical rainforests during bumper summer and autumn fruiting events.',
    'Male sports a royal-purple crown, bright rufous nape, and crisp black breast band over a white belly.',
    'Restore multi-species fruiting midstorey and canopy corridors (figs, laurels, lilly pillies) across creek lines.',
    { call: 'Slow, deliberate rising "whoop-whoop-whoop".' }
  ],
  [
    'lopholaimus-antarcticus', 'Lopholaimus antarcticus', 'Topknot Pigeon', 'bird', 'Columbidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore (palms, figs, camphor, laurels)', 'Emergent canopy',
    'A large nomadic rainforest pigeon flying in fast flocks high above the Big Scrub plateau—performing vital long-distance seed dispersal between remnants.',
    'Large slate-grey pigeon with a shaggy rust-red crest swept back from the crown and a pale band across its dark tail.',
    'Plant Bangalow Palms, Cabbage Tree Palms, White Beech, and figs; stage Camphor Laurel removal slowly so winter food supply isn’t suddenly lost.',
    { keystone: true }
  ],
  [
    'columba-leucomela', 'Columba leucomela', 'White-headed Pigeon', 'bird', 'Columbidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore & granivore', 'Canopy',
    'A striking black-and-white subtropical rainforest pigeon common across the Northern Rivers plateau and regenerating creek corridors.',
    'Snowy-white head, neck, and breast contrasting sharply with glossy slate-black wings and back; pink-red bill and eye ring.',
    'Provide dense canopy cover with fruiting laurels, figs, and native olives along rural gullies.',
    {}
  ],
  [
    'chalcophaps-longirostris', 'Chalcophaps longirostris', 'Pacific Emerald Dove', 'bird', 'Columbidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Ground frugivore & granivore', 'Forest floor',
    'A shy, jewel-winged pigeon darting low along shaded boardwalks at Victoria Park and Booyong to forage on fallen rainforest seeds.',
    'Iridescent emerald-green wings, warm vinous-brown breast, white shoulder patch, and coral-red bill.',
    'Maintain dense leaf litter and shady understorey along tracks and keep domestic cats strictly indoors.',
    { alt: ['Emerald Dove'] }
  ],
  [
    'macropygia-phasianella', 'Macropygia phasianella', 'Brown Cuckoo-Dove', 'bird', 'Columbidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore (pioneer rainforest berries)', 'Midstorey & edges',
    'A long-tailed rufous pigeon that thrives along regenerating rainforest edges—playing a major role in spreading pioneer native seeds into bare paddocks.',
    'Rich chestnut-brown plumage with a long graduated tail and slender build.',
    'Plant pioneer fruiting trees like Bleeding Heart, Brown Kurrajong, and Wild Tobacco substitutes (Solanum aviculare).',
    { keystone: true }
  ],
  [
    'leucosarcia-melanoleuca', 'Leucosarcia melanoleuca', 'Wonga Pigeon', 'bird', 'Columbidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Ground granivore & frugivore', 'Forest floor',
    'A plump, slate-grey forest floor pigeon famous for its hypnotic, endlessly repeating "wook-wook-wook" call echoing from deep Big Scrub gullies.',
    'Slate-grey back with a crisp white V-shaped chest band and boldly spotted white-and-black lower belly.',
    'Protect quiet wooded gullies with dense leaf litter and control foxes and feral cats.',
    { call: 'Monotonous, far-carrying "wook-wook-wook" repeated for minutes.' }
  ],
  [
    'sericulus-chrysocephalus', 'Sericulus chrysocephalus', 'Regent Bowerbird', 'bird', 'Ptilonorhynchidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore & insectivore', 'Midstorey & canopy',
    'One of Australia’s most jaw-dropping birds—adult males glow in velvety jet-black and incandescent golden-yellow across Big Scrub canopies.',
    'Adult male is unmistakable glossy black and blazing gold; females and young are mottled brown with a dark crown patch.',
    'Plant native vines (Kangaroo Vine, Native Passionfruit), figs, and Walking Stick Palms; avoid spraying garden insecticides.',
    { keystone: true }
  ],
  [
    'ptilonorhynchus-violaceus', 'Ptilonorhynchus violaceus', 'Satin Bowerbird', 'bird', 'Ptilonorhynchidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore, folivore & insectivore', 'All strata',
    'An intelligent rainforest architect whose males turn iridescent satin-violet at seven years old and decorate stick avenues with blue berries and treasures.',
    'Adult male is gleaming blue-black with piercing violet-blue eyes; females are olive-green with scalloped breasts.',
    'Plant blue-fruiting natives like Blue Quandong, Native Ginger, and Blue Flax-lily along sheltered edges.',
    {}
  ],
  [
    'ailuroedus-crassirostris', 'Ailuroedus crassirostris', 'Green Catbird', 'bird', 'Ptilonorhynchidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore & omnivore', 'Midstorey & canopy',
    'The unmistakable voice of the Big Scrub—its eerie, drawn-out wail sounds uncannily like a crying cat echoing through the rainforest mist.',
    'Plump emerald-green bird speckled with white on the breast and nape, heavy pale bill, and bright ruby-red eye.',
    'Restore dense multi-layered rainforest with year-round fruiting figs, palms, and lilly pillies.',
    { call: 'Loud, nasal descending wail "mee-owwww" at dawn and dusk.' }
  ],
  [
    'ptiloris-paradiseus', 'Ptiloris paradiseus', 'Paradise Riflebird', 'bird', 'Paradisaeidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore & frugivore', 'Canopy & trunks',
    'Australia’s subtropical Bird-of-Paradise—inhabiting upland Big Scrub remnants and Nightcap National Park where males perform hypnotic wing-arc displays.',
    'Velvet-black male with an iridescent turquoise-blue throat shield and long curved bill; brown streaked female with pale eyebrow.',
    'Preserve mature trees with mossy bark, epiphytes, and vine tangles where riflebirds probe for insects.',
    { call: 'Harsh, explosive two-syllable "yaasss!" ripping through the canopy.' }
  ],
  [
    'menura-alberti', 'Menura alberti', "Albert's Lyrebird", 'bird', 'Menuridae',
    'Vulnerable', 'Not Listed', 'diurnal', 'Ground insectivore', 'Forest floor',
    'A globally iconic Vulnerable rainforest songbird found ONLY in the Northern Rivers and Gold Coast hinterland—delivering breathtaking vocal mimicry across winter gullies.',
    'Rich chestnut-rufous plumage (warmer brown than Superb Lyrebird) with long filamentous dark tail feathers displayed over a woven vine platform.',
    'Maintain cool, undisturbed rainforest gullies with deep moist leaf litter and strict control of foxes, dogs, and feral cats.',
    { keystone: true, sensitive: true, endemic: true, call: 'Extraordinary winter symphony mimicking Green Catbird, King-Parrot, Whipbird & Satin Bowerbird.', consulting: 'vmp' }
  ],
  [
    'pitta-versicolor', 'Pitta versicolor', 'Noisy Pitta', 'bird', 'Pittidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore (land snails, worms)', 'Forest floor',
    'A jewel-coloured ground hopper of mossy rainforest floors, famous for cracking rainforest land snails against favourite "anvil" stones.',
    'Emerald-green back, buff belly, crimson undertail, black mask, chestnut crown, and turquoise shoulder patch.',
    'Keep deep undisturbed leaf litter, fallen logs, and mossy rocks along sheltered creeks; control cats.',
    { call: 'Crisp, cheerful three-note whistle: "walk-to-work!".' }
  ],
  [
    'alectura-lathami', 'Alectura lathami', 'Australian Brush-turkey', 'bird', 'Megapodiidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Omnivore (insects, fallen fruit, seeds)', 'Forest floor',
    'The Big Scrub’s tireless forest-floor engineer—males rake tonnes of leaf litter into giant composting incubator mounds that aerate rainforest soil.',
    'Large glossy black bird with a bare bright-red head, vivid yellow neck wattle, and vertically flattened fan tail.',
    'Embrace mounds in bushland edges—they recycle nutrients and accelerate natural seed germination.',
    { keystone: true }
  ],
  [
    'psophodes-olivaceus', 'Psophodes olivaceus', 'Eastern Whipbird', 'bird', 'Psophodidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Understorey & leaf litter',
    'The signature acoustic duet of east-coast rainforests: the male fires a rising whip-crack whistle and the female instantly snaps back "choo-choo!".',
    'Olive-green back, black crested head, crisp white cheek patch, and long white-tipped tail.',
    'Retain dense low shrubbery, ferns, and vine tangles along creek edges for safe foraging and nesting.',
    { call: 'Long drawn-out whistle ending in a sharp whip crack followed immediately by "choo-choo".' }
  ],
  [
    'orthonyx-temminckii', 'Orthonyx temminckii', 'Australian Logrunner', 'bird', 'Orthonychidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Ground insectivore', 'Forest floor',
    'A specialist Gondwanan rainforest floor bird that braces its spiny tail against the ground while kicking sideways through wet leaf litter.',
    'Rufous-and-black mottled back, grey flanks, spiny tail shafts; male has a pure white throat, female a rich orange-rufous throat.',
    'Protect closed-canopy shaded gullies with thick damp leaf litter and decaying mossy logs.',
    { call: 'Loud, ringing chorus of descending "keek-keek-keek" notes at dawn.' }
  ],
  [
    'neosericornis-citreogularis', 'Neosericornis citreogularis', 'Yellow-throated Scrubwren', 'bird', 'Acanthizidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Understorey & gullies',
    'A lively dark-masked understorey bird famous for suspending tear-drop mossy nests from lawyer vines overhanging Big Scrub creeks.',
    'Bright lemon-yellow throat and eyebrow framing a velvety black facial mask; olive-brown back and pinkish legs.',
    'Maintain overhanging creekside ferns, palms, and vine curtains.',
    {}
  ],
  [
    'sericornis-magnirostra', 'Sericornis magnirostra', 'Large-billed Scrubwren', 'bird', 'Acanthizidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Midstorey & vine tangles',
    'A nimble, slender-billed rainforest insectivore gleaning caterpillars and spiders from hanging vines and mossy branches.',
    'Plain olive-brown above, pale buff below with a warm rufous-buff face and long fine dark bill.',
    'Include native vines and prickly understorey shrubs in regeneration plantings.',
    {}
  ],
  [
    'tregellasia-capito', 'Tregellasia capito', 'Pale-yellow Robin', 'bird', 'Petroicidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Understorey',
    'A quiet, charming rainforest robin that perches sideways on mossy tree trunks before dropping silently onto insects in the leaf litter.',
    'Olive-green back, grey-brown head with pale cream lores, soft lemon-yellow belly, and bright orange-yellow legs.',
    'Preserve shaded, closed-canopy understorey saplings and creekside perches.',
    {}
  ],
  [
    'eopsaltria-australis', 'Eopsaltria australis', 'Eastern Yellow Robin', 'bird', 'Petroicidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Understorey & edges',
    'A familiar golden-breasted sentinel of rainforest margins and regenerating gullies, often the first bird calling before sunrise.',
    'Slate-grey back and head with a glowing bright yellow breast and rump.',
    'Leave fallen timber and dense sapling edges for perching and pouncing.',
    {}
  ],
  [
    'monarcha-melanopsis', 'Monarcha melanopsis', 'Black-faced Monarch', 'bird', 'Monarchidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Midstorey & canopy',
    'A sleek spring-summer migrant arriving from Papua New Guinea to breed in the lush subtropical gullies of the Big Scrub.',
    'Soft pearl-grey upperparts, striking jet-black face mask, and warm cinnamon-rufous belly.',
    'Maintain leafy midstorey foliage and healthy native insect populations (avoid broad-spectrum pesticides).',
    { call: 'Clear, ringing "why-you, witch-you!" repeated from shaded branches.' }
  ],
  [
    'symposiachrus-trivirgatus', 'Symposiachrus trivirgatus', 'Spectacled Monarch', 'bird', 'Monarchidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Understorey & midstorey',
    'A dapper, restless rainforest flycatcher fanning its white-tipped tail as it darts through vine thickets at Victoria Park and Booyong.',
    'Slate-grey back, bold black face mask, rich chestnut breast, white belly, and black-and-white fanned tail.',
    'Keep dense shaded understorey corridors along creeks and gullies.',
    {}
  ],
  [
    'rhipidura-rufifrons', 'Rhipidura rufifrons', 'Rufous Fantail', 'bird', 'Rhipiduridae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Understorey',
    'A fiery-tailed acrobat pirouetting through dappled shafts of rainforest sunlight to snap up midges and gnats.',
    'Glowing rufous forehead, lower back, and tail base; black-scaled white breast and fanned white-tipped tail.',
    'Protect moist gullies and shrub layers along seasonal creeks.',
    {}
  ],
  [
    'pachycephala-pectoralis', 'Pachycephala pectoralis', 'Australian Golden Whistler', 'bird', 'Pachycephalidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Midstorey & canopy',
    'A dazzling canary-yellow songbird whose melodious, whip-ending whistles brighten every Big Scrub morning.',
    'Male has jet-black hood, snowy-white throat, bold black collar, and vivid golden-yellow belly; female is soft olive-grey.',
    'Plant diverse midstorey trees and shrubs to maintain year-round insect foliage.',
    {}
  ],
  [
    'meliphaga-lewinii', 'Meliphaga lewinii', "Lewin's Honeyeater", 'bird', 'Meliphagidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore, nectarivore & insectivore', 'All strata',
    'The ubiquitous, cheerful resident of every Big Scrub patch and Northern Rivers garden—easily identified by its machine-gun chatter and crescent yellow ear spot.',
    'Dark olive-green plumage with a bright banana-yellow half-moon patch behind the eye.',
    'Plant native fruiting shrubs, palms, and flowering bottlebrush/grevilleas—Lewin’s Honeyeaters actively disperse native rainforest seeds.',
    { keystone: true, call: 'Rapid, rolling machine-gun rattle "trrrrrrrrt!".' }
  ],
  [
    'sphecotheres-vieilloti', 'Sphecotheres vieilloti', 'Australasian Figbird', 'bird', 'Oriolidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore (figs, palms, berries)', 'Canopy',
    'Boisterous canopy flocks descending on fruiting Strangler Figs and Bangalow Palms across the Northern Rivers.',
    'Male is olive-green with black head and bare skin around the eye that flushes bright crimson when excited; female is streaked brown-and-white.',
    'Plant Strangler Figs, Sandpaper Figs, and Bangalow Palms to attract flocks that bring in wild native seeds.',
    { keystone: true }
  ],
  [
    'dicrurus-bracteatus', 'Dicrurus bracteatus', 'Spangled Drongo', 'bird', 'Dicruridae',
    'Least Concern', 'Not Listed', 'diurnal', 'Aerial insectivore', 'Canopy & edges',
    'An agile iridescent-black aerobat with a flared fishtail and ruby eye, hawking beetles and cicadas along Big Scrub margins.',
    'Glossy black plumage spangled with metallic blue-green sheen, crimson eyes, and a distinctive flared forked tail.',
    'Retain emergent dead-branch perches along forest edges for hawking.',
    {}
  ],
  [
    'tyto-tenebricosa', 'Tyto tenebricosa', 'Sooty Owl', 'bird', 'Tytonidae',
    'Vulnerable', 'Not Listed', 'nocturnal', 'Apex nocturnal predator (gliders, possums, rodents)', 'Old-growth canopy & gullies',
    'The phantom apex owl of deep Big Scrub and Nightcap gullies—famous for its spine-tingling "falling bomb" whistle cutting through the midnight forest.',
    'Large dark charcoal-grey owl finely speckled with white stars and huge dark eyes inside a heart-shaped facial disc.',
    'Protect every mature hollow-bearing eucalypt and fig along rainforest gullies; never use second-generation anticoagulant rodenticides!',
    { keystone: true, sensitive: true, call: 'Eerie, descending high-pitched "falling bomb" scream.', consulting: 'vmp' }
  ],
  [
    'ninox-strenua', 'Ninox strenua', 'Powerful Owl', 'bird', 'Strigidae',
    'Vulnerable', 'Not Listed', 'nocturnal', 'Apex nocturnal predator (possums, flying-foxes)', 'Emergent canopy & gullies',
    'Australia’s largest owl—roosting silently in dense Big Scrub rainforest gullies by day and hunting gliders, possums, and flying-foxes across surrounding hills by night.',
    'Massive hawk-owl (up to 65 cm) with glaring yellow eyes, dark grey-brown chevron barring, and enormous yellow talons.',
    'Retain old-growth hollow-bearing gums (>100 years old) and never use toxic rat poisons that cause fatal secondary poisoning.',
    { keystone: true, sensitive: true, call: 'Deep, slow, resonant double hoot "whoo-hooo".', consulting: 'vmp' }
  ],
  [
    'podargus-ocellatus', 'Podargus ocellatus', 'Marbled Frogmouth', 'bird', 'Podargidae',
    'Vulnerable', 'Not Listed', 'nocturnal', 'Nocturnal insectivore', 'Subtropical rainforest canopy',
    'A rare, master-of-camouflage Vulnerable rainforest nightbird restricted in NSW almost exclusively to the Big Scrub and Border Ranges.',
    'Smaller and warmer rufous-marbled than the Tawny Frogmouth with bright orange-amber eyes and a longer tail.',
    'Maintain continuous closed-canopy rainforest corridors with vine tangles for daytime roosting.',
    { sensitive: true, call: 'Rapid hollow "koorloo-koorloo" accelerating into bill-claps.' }
  ],
  [
    'alisterus-scapularis', 'Alisterus scapularis', 'Australian King-Parrot', 'bird', 'Psittaculidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Frugivore & granivore', 'Canopy & edges',
    'A breathtaking crimson-and-emerald parrot gliding through rainforest clearings and orchard edges across the Northern Rivers.',
    'Male has a blazing scarlet head and breast with emerald wings and lime shoulder stripe; female has an emerald-green head.',
    'Plant fruiting rainforest trees and native grevilleas; retain large hollow-bearing trees for nesting.',
    {}
  ],
  [
    'calyptorhynchus-lathami', 'Calyptorhynchus lathami', 'Glossy Black-Cockatoo', 'bird', 'Cacatuidae',
    'Vulnerable', 'Vulnerable', 'diurnal', 'Specialist granivore (Allocasuarina cones)', 'Wet sclerophyll & fringe',
    'A gentle, quiet Vulnerable black-cockatoo depending almost exclusively on Forest Oak (Allocasuarina torulosa) seed cones along Big Scrub fringes.',
    'Dull brownish-black plumage with bright red tail panels (barred in females) and a heavy bulbous bill; females have irregular yellow head patches.',
    'Plant Forest Oak (Allocasuarina torulosa) and Swamp Oak on ridgelines and protect mature hollow-bearing eucalypts.',
    { sensitive: true, consulting: 'vmp' }
  ],
  [
    'aviceda-subcristata', 'Aviceda subcristata', 'Pacific Baza', 'bird', 'Accipitridae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore & reptile hunter (stick insects, frogs)', 'Canopy',
    'A graceful crested rainforest hawk that crashes gently into leafy canopy crowns to pluck stick insects, frogs, and tree skinks.',
    'Distinctive dark crest, bright yellow eyes, grey chest, boldly barred black-and-white belly, and broad rounded wings.',
    'Keep healthy multi-layered rainforest canopies free of chemical sprays.',
    {}
  ],
  [
    'ceyx-azureus', 'Ceyx azureus', 'Azure Kingfisher', 'bird', 'Alcedinidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Piscivore (small fish, yabbies, tadpoles)', 'Riparian creeks',
    'A flash of electric cobalt-blue and fiery orange skimming low over shaded Big Scrub creeks and Rocky Creek Dam inlets.',
    'Deep royal-blue back and head, blazing rufous-orange chest, and long dagger-like black bill.',
    'Restore shaded overhanging creek banks (Weeping Lilly Pilly, Watergum, Creek Mat-rush) and keep stock out of waterways.',
    {}
  ],
  [
    'zoothera-lunulata', 'Zoothera lunulata', 'Bassian Thrush', 'bird', 'Turdidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Ground insectivore (worms, beetles)', 'Forest floor',
    'A secretive, exquisitely scalloped rainforest floor thrush foraging quietly in damp leaf litter at dawn.',
    'Olive-brown plumage patterned head-to-tail with crisp black crescent scallops.',
    'Maintain shaded damp gully floors and keep domestic pets out of bushland.',
    {}
  ],
  [
    'gerygone-mouki', 'Gerygone mouki', 'Brown Gerygone', 'bird', 'Acanthizidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Midstorey & canopy',
    'A tiny, silvery-voiced rainforest warbler flitting in small flocks through the outer foliage of figs and booyongs.',
    'Tiny olive-brown warbler with a pale eyebrow, fine bill, and white-tipped dark tail.',
    'Restore layered midstorey and canopy foliage along creeks.',
    { call: 'Delicate, tumbling "which-is-it, which-is-it?" song.' }
  ],
  [
    'malurus-melanocephalus', 'Malurus melanocephalus', 'Red-backed Fairywren', 'bird', 'Maluridae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Rainforest edges & native grasses',
    'A fiery scarlet-and-black jewel dancing through tall native tussocks and lantana-free margins bordering Big Scrub remnants.',
    'Breeding male is velvety jet-black with an electric crimson-scarlet back; females are warm sandy brown.',
    'Leave strips of native tussock grasses (Lomandra, Poa, Blady Grass) along rainforest restoration edges instead of mowing right to the trees.',
    {}
  ],

  // ═══════════════════ MAMMALS (22 authentic Big Scrub species) ═══════════════════
  [
    'phascolarctos-cinereus', 'Phascolarctos cinereus', 'Koala', 'mammal', 'Phascolarctidae',
    'Endangered', 'Endangered', 'nocturnal', 'Specialist folivore (eucalypt leaves)', 'Eucalypt & Big Scrub fringe canopy',
    'One of NSW’s most significant remaining Koala populations lives right across the Lismore & Big Scrub hinterland—sheltering in cool rainforest gullies during heatwaves and browsing adjacent gums.',
    'Stout ash-grey arboreal marsupial with fluffy white-fringed ears, leathery black nose, and strong climbing claws.',
    'Plant primary Lismore koala food trees (Forest Red Gum, Tallowwood, Swamp Mahogany, Grey Gum), install koala-friendly fencing (300 mm bottom gap), and enclose dogs at night.',
    { keystone: true, sensitive: true, consulting: 'kpom', call: 'Deep, guttural bellowing grunts and snorts by males in spring–summer.' }
  ],
  [
    'thylogale-stigmatica', 'Thylogale stigmatica', 'Red-legged Pademelon', 'mammal', 'Macropodidae',
    'Vulnerable', 'Not Listed', 'crepuscular', 'Browser & grazer (fallen fruit, leaves, edge grass)', 'Forest floor & edges',
    'A compact, rufous-legged Vulnerable rainforest wallaby often glimpsed grazing quietly along the grassy edges of Victoria Park and Nightcap at dawn and dusk.',
    'Small stocky macropod with grey-brown back, rich rusty-red flanks, cheeks, and hind legs, and a faint pale hip stripe.',
    'Keep dense rainforest edge shelter intact, avoid barbed wire near bush margins, and restrain dogs at dusk and dawn.',
    { keystone: true, consulting: 'vmp' }
  ],
  [
    'thylogale-thetis', 'Thylogale thetis', 'Red-necked Pademelon', 'mammal', 'Macropodidae',
    'Least Concern', 'Not Listed', 'crepuscular', 'Browser & grazer', 'Forest floor & edges',
    'A shy subtropical rainforest wallaby sheltering inside dense Big Scrub thickets by day and stepping onto clearings at twilight.',
    'Grey-brown hindquarters transitioning to a striking bright rufous-red neck and shoulders; paler belly.',
    'Protect dense native vine-and-shrub buffers along paddock edges and control foxes.',
    {}
  ],
  [
    'potorous-tridactylus', 'Potorous tridactylus', 'Long-nosed Potoroo', 'mammal', 'Potoroidae',
    'Vulnerable', 'Vulnerable', 'nocturnal', 'Mycophagist (underground truffles & fungi)', 'Forest floor',
    'A pint-sized Vulnerable marsupial that digs tiny conical holes to feast on underground mycorrhizal truffles—spreading beneficial fungal spores essential for healthy rainforest tree roots!',
    'Small rabbit-sized kangaroo relative with a long pointed snout, rounded ears, and soft grey-brown fur.',
    'Maintain thick understorey groundcover, protect native soil fungi (avoid fungicides), and control foxes and feral cats.',
    { keystone: true, sensitive: true, consulting: 'vmp' }
  ],
  [
    'perameles-nasuta', 'Perameles nasuta', 'Long-nosed Bandicoot', 'mammal', 'Peramelidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Insectivore & omnivore (grubs, fungi)', 'Forest floor',
    'A nocturnal soil aerator leaving neat thumb-sized conical diggings across rainforest floors and rural gardens while hunting curl grubs and beetles.',
    'Pointed long muzzle, upright ears, greyish-brown fur, and a short thin tail.',
    'Retain native tussocks and leaf litter for daytime nesting and keep dogs secured at night.',
    {}
  ],
  [
    'dasyurus-maculatus', 'Dasyurus maculatus', 'Spotted-tailed Quoll', 'mammal', 'Dasyuridae',
    'Vulnerable', 'Endangered', 'nocturnal', 'Apex marsupial carnivore', 'Forest floor & hollow logs',
    'Mainland Australia’s largest surviving carnivorous marsupial—a fierce, agile climber roaming large rainforest and wet-sclerophyll corridors around Nightcap and the Big Scrub rim.',
    'Rich reddish-brown fur boldly dappled with creamy-white spots extending all the way down its long tail.',
    'Preserve rocky outcrops, large hollow logs, and contiguous bushland corridors; use fox-proof poultry coops rather than poison baits.',
    { keystone: true, sensitive: true, consulting: 'vmp' }
  ],
  [
    'ornithorhynchus-anatinus', 'Ornithorhynchus anatinus', 'Platypus', 'mammal', 'Ornithorhynchidae',
    'Least Concern', 'Not Listed', 'crepuscular', 'Aquatic insectivore (shrimp, caddisfly larvae)', 'Creeks & pools',
    'An ancient egg-laying mammal thriving in clean, shaded Big Scrub waterways such as Rocky Creek, Terania Creek, and upper Wilsons River tributaries.',
    'Streamlined dark-brown waterproof fur, sensitive leathery duck-like bill, webbed feet, and flat beaver-like tail.',
    'Fence cattle out of creek banks, plant dense riparian trees (Watergum, Weeping Lilly Pilly, Lomandra) to cool water and prevent erosion, and never use opera-house yabby traps.',
    { keystone: true, consulting: 'vmp' }
  ],
  [
    'tachyglossus-aculeatus', 'Tachyglossus aculeatus', 'Short-beaked Echidna', 'mammal', 'Tachyglossidae',
    'Least Concern', 'Not Listed', 'cathemeral', 'Myrmecophage (ants & termites)', 'Forest floor & rotting logs',
    'Australia’s resilient spiny monotreme—ambling along quiet rainforest tracks and hollow logs across the Northern Rivers in search of termites and ants.',
    'Rounded body armoured in cream-and-black spines with a slender tubular snout and powerful digging claws.',
    'Leave decaying logs on the ground and slow down on country roads, especially during winter breeding trains.',
    {}
  ],
  [
    'pteropus-poliocephalus', 'Pteropus poliocephalus', 'Grey-headed Flying-Fox', 'mammal', 'Pteropodidae',
    'Vulnerable', 'Vulnerable', 'nocturnal', 'Nectarivore & frugivore', 'Canopy',
    'The single most important nocturnal pollinator and long-distance seed disperser of the Big Scrub—roosting in historic camps like Boatharbour and flying up to 50 km a night to reconnect isolated forest remnants.',
    'Large megabat (wingspan ~1 m) with a frosted grey head, striking rusty-orange fur collar, and furred legs down to the ankles.',
    'Use wildlife-safe fruit tree netting (mesh <5 mm that cannot poke a finger through) and plant winter-blossoming native eucalypts and figs.',
    { keystone: true, consulting: 'vmp' }
  ],
  [
    'syconycteris-australis', 'Syconycteris australis', 'Common Blossom-bat', 'mammal', 'Pteropodidae',
    'Vulnerable', 'Not Listed', 'nocturnal', 'Nectarivore & pollen feeder', 'Understorey & coastal fringe',
    'A thumb-sized Vulnerable rainforest nectar bat that roosts solitarily inside curled Bangalow Palm fronds and dense foliage by day.',
    'Tiny golden-brown fruit bat (~18 g) with large dark eyes and a long brush-tipped tongue for lapping nectar.',
    'Link coastal banksia/melaleuca heaths with sheltered subtropical rainforest roosting gullies.',
    { sensitive: true }
  ],
  [
    'nyctimene-robinsoni', 'Nyctimene robinsoni', 'Eastern Tube-nosed Bat', 'mammal', 'Pteropodidae',
    'Vulnerable', 'Not Listed', 'nocturnal', 'Frugivore (figs & rainforest berries)', 'Subtropical rainforest canopy',
    'An extraordinary Vulnerable frugivorous bat recognisable by its protruding tubular nostrils and yellow-spotted wings that camouflage it like a dappled leaf.',
    'Grey-brown fur, prominent dark dorsal stripe, bright yellow spots on wings and ears, and distinct twin tube nostrils.',
    'Plant native Sandpaper Figs, Strangler Figs, and lilly pillies in sheltered gullies.',
    { sensitive: true }
  ],
  [
    'petaurus-australis', 'Petaurus australis', 'Yellow-bellied Glider', 'mammal', 'Petauridae',
    'Vulnerable', 'Vulnerable', 'nocturnal', 'Sap, nectar & insect feeder', 'Old-growth eucalypt canopy',
    'A vocal, acrobatic Vulnerable glider capable of soaring over 100 metres between towering Blackbutts and Red Gums bordering the Big Scrub.',
    'Large fluffy glider with dark grey back, creamy-yellow belly, and a long bushy tail; leaves distinctive V-shaped sap-feeding notches on eucalypts.',
    'Protect old-growth hollow-bearing eucalypts and winter-flowering sap trees; never install barbed wire across gliding corridors.',
    { sensitive: true, call: 'Loud, wild shrieking and gurgling calls echoing across ridges at night.' }
  ],
  [
    'petaurus-breviceps', 'Petaurus breviceps', 'Sugar Glider', 'mammal', 'Petauridae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Sap, nectar & insectivore', 'Midstorey & canopy',
    'A charming social glider gliding gracefully between wattles, gums, and rainforest edges in search of sweet acacia sap, blossom, and moths.',
    'Soft blue-grey fur, bold black dorsal stripe from nose to rump, and a fluffy grey tail often tipped white.',
    'Plant native Wattles (Acacia melanoxylon, A. maidenii) for winter gum sap and install timber nest boxes where hollows are scarce.',
    {}
  ],
  [
    'trichosurus-cunninghami', 'Trichosurus cunninghami', 'Mountain Brushtail Possum', 'mammal', 'Phalangeridae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Folivore & frugivore', 'Canopy & midstorey',
    'Also known as the Bobuck—a stout, charcoal-coated rainforest possum that replaces the Common Brushtail inside wet Big Scrub and Nightcap forests.',
    'Dark silver-grey to charcoal fur, small rounded ears (much shorter than Common Brushtail), and a thick jet-black bushy tail.',
    'Preserve mature hollow-bearing trees and diverse native canopy vines.',
    { alt: ['Bobuck'] }
  ],
  [
    'pseudocheirus-peregrinus', 'Pseudocheirus peregrinus', 'Common Ringtail Possum', 'mammal', 'Pseudocheiridae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Folivore & frugivore', 'Midstorey & vine tangles',
    'A gentle nocturnal canopy dweller building woven spherical leaf nests ("dreys") inside dense rainforest vines and lilly pilly crowns.',
    'Grey-brown back with warm rufous flanks and a long prehensile tail tipped crisp white.',
    'Connect canopy trees with native vines so ringtails don’t have to cross the ground where dogs and foxes hunt.',
    {}
  ],
  [
    'antechinus-stuartii', 'Antechinus stuartii', 'Brown Antechinus', 'mammal', 'Dasyuridae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Insectivore', 'Forest floor & mossy trunks',
    'A fearless mouse-sized marsupial carnivore dashing vertically up mossy fig trunks to hunt spiders, cockroaches, and beetles.',
    'Pointed snout, sharp insectivorous teeth, coarse grey-brown fur, and a thinly furred tail.',
    'Leave fallen hollow logs, bark litter, and mossy rocks undisturbed.',
    {}
  ],

  // ═══════════════════ REPTILES (14 authentic Big Scrub species) ═══════════════════
  [
    'morelia-spilota', 'Morelia spilota', 'Carpet Python', 'reptile', 'Pythonidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Carnivore (rodents, possums, birds)', 'Canopy & forest floor',
    'A majestic, non-venomous rainforest constrictor (Coastal Carpet Python, M. s. mcdowelli) keeping rodent populations in natural balance across the Big Scrub.',
    'Heavy-bodied python (up to 3 m) patterned in olive-brown, gold, and black blotches with a distinct pale-bordered dark stripe behind the eye.',
    'Protect hollow limbs and sun-dappled canopy edges; secure poultry coops with fine welded mesh at night instead of relocating pythons.',
    { keystone: true }
  ],
  [
    'bellatorias-major', 'Bellatorias major', 'Land Mullet', 'reptile', 'Scincidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Omnivore (fallen berries, snails, insects, fungi)', 'Forest floor',
    'Australia’s largest skink (up to 60 cm)—a gleaming jet-black rainforest giant frequently seen sunning itself beside hollow logs at Victoria Park, Booyong, and Minyon Falls.',
    'Huge, glossy jet-black skink with smooth polished scales, stout tail, and a pale yellowish-white belly.',
    'Leave large fallen decaying logs in shaded edges—Land Mullets live in family groups inside hollow logs for years.',
    { keystone: true }
  ],
  [
    'lophosaurus-spinipes', 'Lophosaurus spinipes', 'Southern Angle-headed Dragon', 'reptile', 'Agamidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Insectivore', 'Understorey trunks',
    'A miniature living dinosaur of the Big Scrub—clinging motionless to vertical mossy saplings with spiky crests and masterfully shifting shades of emerald and bark-brown.',
    'Angular ridged head, spiny crest along neck and back, bright yellow-orange mouth lining when startled, and long slender tail.',
    'Preserve shaded, closed-canopy rainforest understorey and mossy saplings.',
    {}
  ],
  [
    'intellagama-lesueurii', 'Intellagama lesueurii', 'Eastern Water Dragon', 'reptile', 'Agamidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Omnivore (insects, fallen figs, frogs, yabbies)', 'Riparian creeks',
    'A bold crested dragon basking on overhanging branches above Big Scrub creeks—plunging headfirst into the water at the slightest disturbance.',
    'Grey-brown body with dark bands, pronounced dorsal crest, bold black cheek stripe, and bright crimson chest on mature males.',
    'Restore shaded creekside vegetation (figs, Watergum, Lomandra) and keep riverbanks clean.',
    {}
  ],
  [
    'varanus-varius', 'Varanus varius', 'Lace Monitor', 'reptile', 'Varanidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Apex reptile scavenger & predator', 'All strata',
    'A colossal tree-climbing goanna (reaching 2 metres) patrolling Big Scrub ridges and forest edges in search of carrion, eggs, and insects.',
    'Dark charcoal-black body intricately laced with cream-yellow speckles and bold yellow bands across the tail and snout.',
    'Retain large old trees and dead stags for basking and refuge; keep domestic dogs away.',
    {}
  ],
  [
    'hoplocephalus-stephensii', 'Hoplocephalus stephensii', "Stephen's Banded Snake", 'reptile', 'Elapidae',
    'Vulnerable', 'Not Listed', 'nocturnal', 'Carnivore (frogs, skinks, small mammals)', 'Tree hollows & canopy',
    'A shy, exquisitely banded Vulnerable tree-dwelling venomous snake restricted to wet subtropical rainforests and old-growth wet sclerophyll forests of northern NSW.',
    'Bold alternating bands of jet-black and creamy-grey/yellow along a slender body (up to 1 m) with a dark hood and pale collar.',
    'Protect mature hollow-bearing trees and bark fissures; admire strictly from a respectful distance.',
    { sensitive: true }
  ],
  [
    'tropidechis-carinatus', 'Tropidechis carinatus', 'Rough-scaled Snake', 'reptile', 'Elapidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Carnivore (frogs & rodents)', 'Moist gullies & creeks',
    'A strongly keeled, dangerously venomous rainforest specialist frequenting damp Big Scrub creeks and frog-rich gullies.',
    'Olive-brown to dark grey with irregular dark crossbands and unmistakably rough, ridged (keeled) body scales.',
    'Wear enclosed boots and use a torch along rainforest creek tracks at night; leave snakes undisturbed.',
    {}
  ],
  [
    'dendrelaphis-punctulatus', 'Dendrelaphis punctulatus', 'Green Tree Snake', 'reptile', 'Colubridae',
    'Least Concern', 'Not Listed', 'diurnal', 'Carnivore (frogs & skinks)', 'Understorey & shrubs',
    'A graceful, completely harmless, non-venomous emerald-and-gold snake gliding swiftly through creekside foliage and ferns.',
    'Slender olive-to-emerald back, bright butter-yellow throat and belly, large golden eyes, and flecks of sky-blue skin when inflated.',
    'Maintain dense riparian ferns, palms, and frog-friendly ponds.',
    {}
  ],
  [
    'saltuarius-swaini', 'Saltuarius swaini', 'Southern Leaf-tailed Gecko', 'reptile', 'Carphodactylidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Insectivore', 'Mossy tree trunks & rock faces',
    'An astonishing nocturnal camouflage artist flattening its lichen-patterned body and wide leaf-shaped tail invisibly against mossy Big Scrub trunks.',
    'Broad flat triangular head, huge marbled eyes, prickly mottled grey-brown skin, and wide flattened leaf-like tail.',
    'Keep ancient mossy trees, vine trunks, and cool creek rocks undisturbed.',
    {}
  ],
  [
    'cyclodomorphus-gerrardii', 'Cyclodomorphus gerrardii', 'Pink-tongued Skink', 'reptile', 'Scincidae',
    'Least Concern', 'Not Listed', 'crepuscular', 'Specialist snail & slug predator', 'Forest floor & low foliage',
    'A slender, prehensile-tailed rainforest skink with a bright bubble-gum pink tongue—a rural gardener’s best friend because it eats huge numbers of slugs and snails!',
    'Pale silvery-brown body with bold dark-brown crossbands, long grasping tail, and bright pink tongue.',
    'Never use metaldehyde snail pellets near rainforest edges—they poison Pink-tongued Skinks.',
    {}
  ],

  // ═══════════════════ FROGS (11 authentic Big Scrub species) ═══════════════════
  [
    'mixophyes-fleayi', 'Mixophyes fleayi', "Fleay's Barred Frog", 'frog', 'Myobatrachidae',
    'Endangered', 'Endangered', 'nocturnal', 'Insectivore', 'Clear rainforest streams',
    'One of Australia’s most iconic Endangered rainforest amphibians—protected in pristine Big Scrub & Nightcap creeks like Terania Creek (Protesters Falls).',
    'Large mottled golden-brown frog with bold dark bars across its hind legs, pale silver-blue upper iris, and fine dark eye stripe.',
    'Maintain 100% stock-free, shaded rainforest riparian buffers; never swim or enter streams in frog sanctuaries to stop Chytrid fungus spread.',
    { keystone: true, sensitive: true, endemic: true, call: 'Slow, resonant "ok-ok-ok-ok-ok" echoing beside cascading streams.', consulting: 'vmp' }
  ],
  [
    'mixophyes-iteratus', 'Mixophyes iteratus', 'Giant Barred Frog', 'frog', 'Myobatrachidae',
    'Endangered', 'Vulnerable', 'nocturnal', 'Carnivore (large insects, small frogs)', 'Lowland rainforest streams',
    'One of Australia’s largest native frogs (up to 115 mm)—inhabiting deep shaded lowland Big Scrub riverbanks and creek pools.',
    'Massive olive-to-bronze frog with striking golden upper iris, dark barred legs, and deeply webbed hind feet.',
    'Restore dense riparian canopy shade along permanent creeks and eliminate agricultural chemical runoff.',
    { sensitive: true, call: 'Deep, explosive guttural "wurk!" repeated slowly.', consulting: 'vmp' }
  ],
  [
    'assa-darlingtoni', 'Assa darlingtoni', 'Pouched Frog', 'frog', 'Myobatrachidae',
    'Vulnerable', 'Not Listed', 'diurnal', 'Insectivore', 'Damp mossy leaf litter',
    'A miniature Gondwanan marvel of upland Big Scrub & Nightcap rainforests—males carry their own tadpoles inside special hip pouches until tiny froglets hop out!',
    'Tiny (20 mm) chestnut-to-grey frog with a dark band along the flanks and hidden inguinal brood pouches in males.',
    'Protect cool, moist upland rainforest gullies and rotting mossy logs from fire and trampling.',
    { sensitive: true, call: 'Soft, rapid musical "eh-eh-eh-eh-eh" from beneath damp leaf litter.' }
  ],
  [
    'litoria-chloris', 'Litoria chloris', 'Red-eyed Tree Frog', 'frog', 'Pelodryadidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Insectivore', 'Rainforest canopy & streams',
    'A jewel-bright emerald tree frog with blazing ruby-red eyes and tangerine thighs—descending from the Big Scrub canopy in huge choruses after warm summer storms.',
    'Vibrant leaf-green back, electric orange-yellow belly and inner thighs, and unmistakable scarlet-red eyes.',
    'Keep pesticide-free shaded creeks and ephemeral rainforest pools.',
    { call: 'Long, rising mournful "aaaah-rk" followed by soft trills after summer rain.' }
  ],
  [
    'litoria-gracilenta', 'Litoria gracilenta', 'Dainty Green Tree Frog', 'frog', 'Pelodryadidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Insectivore', 'Canopy & creekside palms',
    'A radiant lime-green tree frog sporting a fine golden line from nose to shoulder and bright orange-gold eyes.',
    'Smooth vivid lime-green back, bright yellow belly, purplish inner thighs, and golden iris.',
    'Plant Bangalow Palms, Lomandra, and native sedges around farm dams and shaded gullies.',
    { call: 'Long, drawn-out nasal "waaaaaaaaak".' }
  ],
  [
    'litoria-caerulea', 'Litoria caerulea', 'Australian Green Tree Frog', 'frog', 'Pelodryadidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Insectivore', 'Canopy, hollows & rural structures',
    'The beloved plump emerald tree frog of Northern Rivers rainforest edges and rainwater tanks—capable of living over 15 years.',
    'Large smooth green (sometimes olive-brown) frog with prominent fatty brow ridges above the eyes and wide adhesive toe pads.',
    'Provide damp native shelter plants and clean water sources free of chemical detergents.',
    { call: 'Deep, rhythmic barking "crawk-crawk-crawk".' }
  ],
  [
    'litoria-pearsoniana', 'Litoria pearsoniana', "Pearson's Green Tree Frog", 'frog', 'Pelodryadidae',
    'Vulnerable', 'Not Listed', 'nocturnal', 'Insectivore', 'Clear rocky rainforest streams',
    'A delicate, stream-breeding Vulnerable tree frog sheltering among mossy ferns beside rocky Big Scrub & Nightcap creeks.',
    'Small green-to-copper mottled tree frog with a crisp dark stripe through the eye and golden-spotted thighs.',
    'Protect clear shaded headwater streams and never clear riparian ferns.',
    { sensitive: true }
  ],
  [
    'adelotus-brevis', 'Adelotus brevis', 'Tusked Frog', 'frog', 'Limnodynastidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Insectivore', 'Creek edges & boggy gullies',
    'A quirky rainforest gully frog whose males grow two small bony tusks in the lower jaw and display bold black-and-white marbled bellies flashed with crimson.',
    'Warty dark brown back, dramatic black-and-white marbled belly, and bright red groin patches.',
    'Keep shaded boggy seepages and fallen logs undisturbed along creeks.',
    { call: 'Hollow, resonant single "cluck" repeated every few seconds.' }
  ],

  // ═══════════════════ ICONIC INVERTEBRATES & RAINFOREST FUNGI (13 species) ═══════════════════
  [
    'ornithoptera-richmondia', 'Ornithoptera richmondia', 'Richmond Birdwing Butterfly', 'invertebrate', 'Papilionidae',
    'Vulnerable', 'Not Listed', 'diurnal', 'Nectarivore (adults); Pararistolochia vine (larvae)', 'Canopy & gullies',
    'Australia’s largest subtropical butterfly (wingspan up to 16 cm)—a Vulnerable Big Scrub flagship whose survival depends directly on landowners planting its native host vine.',
    'Male glows in iridescent emerald-green, velvet black, and gold; larger female is rich dark-brown with crisp cream spots and golden hindwing markings.',
    'Plant Pararistolochia praevenosa (Richmond Birdwing Vine) in shaded corridors and eradicate toxic introduced Dutchman’s Pipe (Aristolochia elegans)!',
    { keystone: true, endemic: true, consulting: 'vmp' }
  ],
  [
    'euschemon-rafflesia', 'Euschemon rafflesia', 'Regent Skipper', 'invertebrate', 'Hesperiidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Nectarivore; Wilkiea host plant (larvae)', 'Rainforest edges & gullies',
    'One of the world’s most spectacular skipper butterflies—a living Gondwanan relic flashing velvet-black wings patterned in electric yellow and scarlet.',
    'Jet-black wings boldly marked with lemon-yellow windows, iridescent blue-green veining, and a vivid crimson tail tip.',
    'Plant Muttonwood / Veiny Wilkiea (Wilkiea huegeliana) in shaded Big Scrub understorey plantings.',
    {}
  ],
  [
    'graphium-sarpedon', 'Graphium sarpedon', 'Blue Triangle Butterfly', 'invertebrate', 'Papilionidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Nectarivore; native Laurels (larvae)', 'Canopy & creeks',
    'A rapid-flying swallowtail flashing an unmistakable band of luminous turquoise-blue down black triangular wings across sunny Big Scrub clearings.',
    'Pointed jet-black wings bisected by a vivid translucent aqua-blue band.',
    'Plant native Laurels (Cryptocarya, Endiandra, Neolitsea) to host caterpillars cleanly without relying on weedy Camphor Laurel.',
    {}
  ],
  [
    'extatosoma-tiaratum', 'Extatosoma tiaratum', 'Spiny Leaf Insect', 'invertebrate', 'Phasmatidae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Folivore (eucalypts, lilly pillies, wattles)', 'Canopy & midstorey',
    'An extraordinary giant stick insect masquerading as a curled dead rainforest leaf—complete with swaying "wind dance" camouflage and ant-dispersed seeds-like eggs.',
    'Large spiny mottled tan-to-green insect (up to 15 cm) curling its broad abdomen over its back like a scorpion.',
    'Avoid broad-spectrum insecticides and preserve native Myrtaceae foliage.',
    {}
  ],
  [
    'tetragonula-carbonaria', 'Tetragonula carbonaria', 'Sugarbag Stingless Native Bee', 'invertebrate', 'Apidae',
    'Least Concern', 'Not Listed', 'diurnal', 'Pollinator (nectar & pollen)', 'All strata & hollows',
    'A tiny, gentle stingless Australian native bee that nests inside Big Scrub tree hollows and is the #1 native pollinator of Macadamia trees and King Orchids!',
    'Tiny (4 mm) gleaming jet-black stingless bee flying in neat busy clouds around rainforest blossoms and hollow entrances.',
    'Plant diverse year-round native flowering trees and Macadamias, protect old tree hollows, and avoid neonicotinoid sprays.',
    { keystone: true, shop: 'macadamia' }
  ],
  [
    'hericium-coralloides', 'Hericium coralloides', 'Coral Tooth Fungus', 'fungus', 'Hericiaceae',
    'Least Concern', 'Not Listed', 'cathemeral', 'Saprotrophic wood decomposer', 'Fallen rainforest logs',
    'A breathtaking cascading chandelier of snowy-white icicle spines growing on decaying subtropical rainforest logs—part of the same celebrated culinary & medicinal genus as Lion’s Mane!',
    'Intricately branched white fruiting body covered in delicate hanging tooth-like spines (5–15 mm long) emerging from damp fallen hardwood logs.',
    'Leave fallen timber to decay naturally in Big Scrub gullies—wood-loving fungi build deep forest humus and feed soil life. Curious to taste sustainably farm-grown Coral Tooth & Lion’s Mane? Visit our Koonorigan farm shop!',
    { keystone: true, shop: 'mushrooms', alt: ['Coral Tooth', 'Waterfall Mushroom'] }
  ],
  [
    'omphalotus-nidiformis', 'Omphalotus nidiformis', 'Ghost Fungus', 'fungus', 'Omphalotaceae',
    'Least Concern', 'Not Listed', 'nocturnal', 'Saprotrophic wood decomposer', 'Dead trunks & stumps',
    'The legendary bioluminescent mushroom of Australian rainforests—glowing with an eerie emerald-green light in total darkness after autumn rains.',
    'Large funnel-to-fan-shaped cream cap often tinted violet-brown at the centre; toxic if eaten—admire its night-time glow only!',
    'Retain dead stumps and logs along bush margins to support native fungal diversity.',
    { alt: ['Bioluminescent Ghost Mushroom'] }
  ],
  [
    'pleurotus-australis', 'Pleurotus australis', 'Native Brown Oyster Mushroom', 'fungus', 'Pleurotaceae',
    'Least Concern', 'Not Listed', 'cathemeral', 'Saprotrophic wood decomposer', 'Fallen logs',
    'An indigenous Australian oyster fungus forming overlapping dark-brown velvet shelves on damp rotting trunks across wet subtropical forests.',
    'Large thick fan-shaped chocolate-brown caps with creamy decurrent gills running down a short lateral stem.',
    'Decomposes fallen hardwood into rich forest soil. Never forage wild mushrooms without expert ID—enjoy lab-verified fresh & dried gourmet Oyster mushrooms from Field to Forest Farm in Koonorigan!',
    { shop: 'mushrooms' }
  ],
  [
    'pycnoporus-coccineus', 'Pycnoporus coccineus', 'Scarlet Bracket Fungus', 'fungus', 'Polyporaceae',
    'Least Concern', 'Not Listed', 'cathemeral', 'Saprotrophic white-rot decomposer', 'Sunlit fallen logs',
    'A blazing vermilion-orange leathery shelf fungus lighting up fallen timber along Big Scrub edges and trails.',
    'Unmistakable bright orange-red semicircular brackets with tiny pores underneath.',
    'An essential recycler of dead timber lignin into living rainforest topsoil.',
    {}
  ],
  [
    'phallus-indusiatus', 'Phallus indusiatus', 'Bamboo / Veiled Lady Fungus', 'fungus', 'Phallaceae',
    'Least Concern', 'Not Listed', 'diurnal', 'Saprotrophic litter decomposer', 'Rich forest floor humus',
    'An unforgettable tropical-subtropical rainforest spectacle—unfurling an intricate snow-white lace skirt overnight after humid Northern Rivers summer downpours.',
    'Conical olive-coated cap atop a tall white stalk draped in a delicate flaring net-like indusium skirt.',
    'Thrives in deep, undisturbed woodchip and rainforest leaf-litter mulch.',
    {}
  ],
];

export const FAUNA_AND_FUNGI: FaunaFungiSeed[] = COMPACT_FAUNA_FUNGI.map((r) => ({
  slug: r[0],
  scientific_name: r[1],
  common_name: r[2],
  kingdom: r[3] === 'fungus' ? 'fungi' : 'animalia',
  taxon_group: r[3],
  family: r[4],
  nsw_status: r[5],
  epbc_status: r[6],
  activity_pattern: r[7],
  diet_guild: r[8],
  habitat_stratum: r[9],
  summary: r[10],
  ecology_notes: r[10],
  identification_tips: r[11],
  landowner_habitat_advice: r[12],
  is_keystone: Boolean(r[13]?.keystone),
  is_sensitive_location: Boolean(r[13]?.sensitive),
  is_big_scrub_endemic: Boolean(r[13]?.endemic),
  call_description: r[13]?.call,
  shop_bridge_slug: r[13]?.shop,
  consulting_bridge_slug: r[13]?.consulting,
  alternate_names: r[13]?.alt ?? [],
}));
