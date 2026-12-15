import type { RemnantRecord } from './types';

export const REMNANTS: RemnantRecord[] = [
  {
    slug: 'victoria-park-nature-reserve',
    name: 'Victoria Park Nature Reserve',
    suburb: 'Dalwood / Alstonville',
    lga: 'Ballina Shire',
    area_ha: 17.5,
    public_access: 'open',
    lat: -28.9022,
    lng: 153.4117,
    managing_agency: 'NSW National Parks & Wildlife Service (NPWS)',
    summary:
      'The most famous and accessible surviving patch of original lowland Big Scrub rainforest—home to towering buttressed Strangler Figs, Giant Stinging Trees, and a wheelchair-accessible boardwalk.',
    visitor_guide_md: `Victoria Park Nature Reserve preserves 17.5 hectares of true lowland subtropical rainforest on rich red krasnozem basalt soil near Alstonville. Half of the reserve is original old-growth Big Scrub that escaped the late-19th-century clearing, while the surrounding buffer has been carefully regenerated over decades.

### What Makes It Special
Step onto the elevated 300-metre boardwalk and you immediately drop several degrees in temperature beneath a 35-metre canopy of **Moreton Bay Figs** (*Ficus macrophylla*), **White Booyongs** (*Heritiera trifoliolata*), **Black Beans** (*Castanospermum australe*), and **Yellow Carabeens** (*Sloanea woollsii*). Look up for massive Bird's Nest Ferns and Staghorns clinging to upper boughs, and listen for the booming "wollock-a-woo" call of the **Wompoo Fruit-Dove**.

### Practical Visitor Tips
- **Access:** Sealed road off Victoria Park Road, 4 km south of Alstonville (20 min from Lismore, 30 min from Byron Bay).
- **Facilities:** Wheelchair-accessible timber boardwalk, shaded picnic shelter, electric BBQs, interpretive signage, and accessible toilets.
- **Safety & Etiquette:** Stay strictly on the boardwalk to protect fragile roots and avoid **Giant Stinging Trees** (*Dendrocnide excelsa*) near the trail edge. Clean mud from boots before entering to stop the spread of Myrtle Rust and Phytophthora. No dogs or drones permitted.`,
    facilities: ['Wheelchair Boardwalk', 'Toilets', 'Picnic Tables', 'Electric BBQs', 'Interpretive Signs', 'Sealed Parking'],
    best_seasons: 'Year-round. Winter–Spring (Jun–Oct) for crisp birdwatching and dry walks; Summer (Dec–Mar) for fruiting figs and lush canopy.',
    featured_species_slugs: [
      'ficus-watkinsiana',
      'ficus-macrophylla',
      'heritiera-trifoliolata',
      'dendrocnide-excelsa',
      'castanospermum-australe',
      'ptilinopus-magnificus',
      'alectura-lathami',
      'sericulus-chrysocephalus',
      'thylogale-stigmatica',
    ],
  },
  {
    slug: 'booyong-flora-reserve',
    name: 'Booyong Flora Reserve',
    suburb: 'Booyong / Clunes',
    lga: 'Byron / Lismore border',
    area_ha: 13.0,
    public_access: 'open',
    lat: -28.7453,
    lng: 153.4426,
    managing_agency: 'NSW NPWS / Forestry Heritage Reserve',
    summary:
      'A cathedral-like 13-hectare alluvial lowland remnant alongside the Wilsons River, renowned for colossal plank-buttressed White and Black Booyongs and rich frugivore birdlife.',
    visitor_guide_md: `Tucked between Clunes and Bangalow along the fertile alluvial flats of the Wilsons River, **Booyong Flora Reserve** is one of the finest remaining examples of riverine Big Scrub rainforest.

### What Makes It Special
The reserve takes its name from its towering **White Booyongs** (*Heritiera trifoliolata*) and **Black Booyongs** (*Heritiera actinophylla*) whose sweeping ribbon buttresses anchor them in soft floodplain soil. In spring and summer, the canopy hums with **Rose-crowned Fruit-Doves**, **Australasian Figbirds**, **Regent Bowerbirds**, and **Emerald Doves** foraging on fallen seeds along the quiet walking loop.

### Practical Visitor Tips
- **Access:** Booyong Road, off Bangalow Road between Clunes and Nashua. Small gravel parking area near the railway bridge.
- **Conditions:** Trail can be muddy after heavy rain; wear closed-toe hiking shoes and check for leeches during humid summer periods.
- **Local Tip:** Combine Booyong with a scenic drive through Clunes, Eltham, and Koonorigan—right in the historic heart of the Big Scrub.`,
    facilities: ['Walking Loop', 'Small Gravel Carpark', 'Interpretive Board'],
    best_seasons: 'May–November for dry footing; September–February for fruiting rainforest trees and active bowerbirds.',
    featured_species_slugs: [
      'heritiera-trifoliolata',
      'heritiera-actinophylla',
      'syzygium-francisii',
      'ficus-coronata',
      'ptilinopus-regina',
      'chalcophaps-longirostris',
      'ailuroedus-crassirostris',
      'bellatorias-major',
    ],
  },
  {
    slug: 'davis-scrub-nature-reserve',
    name: 'Davis Scrub Nature Reserve',
    suburb: 'Alstonville',
    lga: 'Ballina Shire',
    area_ha: 13.7,
    public_access: 'restricted',
    lat: -28.8878,
    lng: 153.4189,
    managing_agency: 'NSW National Parks & Wildlife Service (NPWS)',
    summary:
      'One of the purest surviving upland basalt remnants of the Big Scrub—a vital scientific seedbank harbouring over 200 native plant species and multiple Critically Endangered trees.',
    visitor_guide_md: `Sitting just kilometres from Victoria Park on the Alstonville Plateau, **Davis Scrub Nature Reserve** is among the most botanically intact remnants of the original 75,000-hectare Big Scrub.

### Conservation Significance
Because Davis Scrub has experienced minimal historical logging compared to other patches, it preserves rare mature individuals of threatened Big Scrub endemics including **Davidson's Plum** (*Davidsonia jerseyana*), **Rough-shelled Bush Nut** (*Macadamia tetraphylla*), **Red Lilly Pilly** (*Syzygium hodgkinsoniae*), and **Spiny Gardenia** (*Randia moorei*). It serves as a flagship research site for the *Science Saving Rainforests* genetic rescue program.

### Visitor Access Notice
To protect its exceptionally sensitive understorey and threatened seedlings from trampling and Myrtle Rust, **Davis Scrub has no formal public walking trails or visitor facilities**. View it respectfully from the perimeter road, and head 5 minutes south to **Victoria Park Nature Reserve** for an immersive boardwalk walk through the exact same basalt rainforest community.`,
    facilities: ['Conservation Sanctuary (No Public Trails)', 'Perimeter Viewing Only'],
    best_seasons: 'Protected scientific sanctuary—visit nearby Victoria Park Nature Reserve for walking access.',
    featured_species_slugs: [
      'macadamia-tetraphylla',
      'davidsonia-jerseyana',
      'syzygium-hodgkinsoniae',
      'randia-moorei',
      'diploglottis-campbellii',
      'araucaria-cunninghamii',
      'ptilinopus-magnificus',
    ],
  },
  {
    slug: 'boatharbour-nature-reserve',
    name: 'Boatharbour Nature Reserve',
    suburb: 'Boatharbour / Lismore',
    lga: 'Lismore City Council',
    area_ha: 22.0,
    public_access: 'open',
    lat: -28.7745,
    lng: 153.3568,
    managing_agency: 'NSW National Parks & Wildlife Service (NPWS)',
    summary:
      'A lush Wilsons River floodplain Big Scrub remnant just 10 minutes northeast of Lismore, famous for its seasonal Grey-headed Flying-Fox maternity camp and riverine rainforest canopy.',
    visitor_guide_md: `Perched on a bend of the Wilsons River between Lismore and Clunes, **Boatharbour Nature Reserve** protects 22 hectares of rich alluvial subtropical rainforest—one of the largest lowland floodplain remnants left in the Lismore basin.

### Ecological Highlights
Boatharbour is a critical refuge for the Vulnerable **Grey-headed Flying-Fox** (*Pteropus poliocephalus*), which roosts here in large seasonal camps and performs the vital ecological work of pollinating eucalypts and dispersing rainforest seeds across up to 50 km each night. Towering **Weeping Lilly Pillies** (*Waterhousea floribunda*), **Black Beans**, and **Sandpaper Figs** stabilise the riverbanks.

### Visitor Etiquette
- **Access:** Via McKenzie Road off Bangalow Road, Boatharbour.
- **Respect the Camp:** Keep voices low and do not disturb roosting flying-foxes, especially during spring/summer birthing months (Oct–Feb). Never handle grounded bats.`,
    facilities: ['Informal Perimeter Tracks', 'Roadside Parking'],
    best_seasons: 'Autumn–Winter (Apr–Sep) for quiet walking and dusk fly-outs of flying-foxes.',
    featured_species_slugs: [
      'pteropus-poliocephalus',
      'waterhousea-floribunda',
      'castanospermum-australe',
      'ficus-coronata',
      'syzygium-luehmannii',
      'lopholaimus-antarcticus',
      'intellagama-lesueurii',
    ],
  },
  {
    slug: 'andrew-johnston-big-scrub-nature-reserve',
    name: 'Andrew Johnston Big Scrub Nature Reserve',
    suburb: 'Whian Whian / Dunoon',
    lga: 'Lismore City Council',
    area_ha: 21.0,
    public_access: 'open',
    lat: -28.6458,
    lng: 153.3422,
    managing_agency: 'NSW National Parks & Wildlife Service (NPWS)',
    summary:
      'An upland Big Scrub sanctuary near Dunoon & Whian Whian where lowland basalt subtropical rainforest meets warm-temperate Coachwood gullies and ancient Hoop Pines.',
    visitor_guide_md: `Named in honour of local conservationist Andrew Johnston, this 21-hectare reserve sits near the northern edge of the historic Big Scrub plateau where rainfall soars above 2,200 mm per year.

### Ecological Character
High rainfall and cool upland elevations produce dense mossy trunks draped with **King Orchids**, **Crows Nest Ferns**, and climbing palms (*Calamus muelleri*). This corridor links the lowland Big Scrub remnants directly to the massive Gondwana World Heritage expanse of Nightcap National Park and Whian Whian State Conservation Area.

### Visitor Notes
Located near Rocky Creek Dam and Dunoon. Best explored alongside the nearby **Big Scrub Loop Track** and **Rocky Creek Dam** trails which offer well-maintained parking, toilets, and signage.`,
    facilities: ['Adjacent to Rocky Creek Dam Facilities', 'Conservation Area'],
    best_seasons: 'April–November for crisp highland rainforest walks.',
    featured_species_slugs: [
      'araucaria-cunninghamii',
      'sloanea-woollsii',
      'menura-alberti',
      'ptiloris-paradiseus',
      'mixophyes-fleayi',
      'lophosaurus-spinipes',
    ],
  },
  {
    slug: 'rocky-creek-dam',
    name: 'Rocky Creek Dam Rainforest',
    suburb: 'Dunoon / Dorroughby',
    lga: 'Lismore City Council',
    area_ha: 185.0,
    public_access: 'open',
    lat: -28.6378,
    lng: 153.3444,
    managing_agency: 'Rous County Council',
    summary:
      'One of the Northern Rivers’ best family-friendly rainforest destinations—offering lakeside subtropical walks, giant Red Cedars, a Water Gallery, and lush picnic lawns.',
    visitor_guide_md: `Managed by Rous County Council as the primary drinking water storage for the Northern Rivers, **Rocky Creek Dam** sits in an extraordinary amphitheatre of regenerated and remnant Big Scrub and Nightcap rainforest.

### Why Visitors Love It
Four well-signposted rainforest walking tracks radiate from the grassy lakeside picnic grounds, including the shaded **Cedar Walk** (passing magnificent **Red Cedars**, *Toona ciliata*, and **Bangalow Palms**) and the **Platypus Walk** overlooking quiet backwaters where **Platypus** (*Ornithorhynchus anatinus*) and **Azure Kingfishers** are often spotted at dawn and dusk.

### Practical Visitor Tips
- **Facilities:** Large sealed carpark, covered picnic shelters, free BBQs, clean toilets, playground, and the educational Water Gallery.
- **Catchment Rules:** Because this is a drinking water catchment, **no swimming, fishing, boating, or domestic dogs** are permitted.
- **Nearby:** Just 10 minutes from Dunoon village and 15 minutes from **Field to Forest Farm** in Koonorigan!`,
    facilities: ['Toilets', 'Free BBQs', 'Picnic Shelters', 'Playground', 'Multiple Trails', 'Sealed Parking'],
    best_seasons: 'Year-round; autumn and spring mornings are magical for mist over the dam and platypus sightings.',
    featured_species_slugs: [
      'toona-ciliata',
      'archontophoenix-cunninghamiana',
      'ornithorhynchus-anatinus',
      'ceyx-azureus',
      'psophodes-olivaceus',
      'litoria-chloris',
      'alectura-lathami',
    ],
  },
  {
    slug: 'minyon-falls-nightcap',
    name: 'Minyon Falls & Nightcap National Park',
    suburb: 'Whian Whian / Repentance Creek',
    lga: 'Byron / Lismore Shires',
    area_ha: 8080.0,
    public_access: 'open',
    lat: -28.6134,
    lng: 153.3849,
    managing_agency: 'NSW National Parks & Wildlife Service (NPWS)',
    summary:
      'Part of the Gondwana Rainforests of Australia World Heritage Area—where a 100-metre cliff plunges into a deep palm-filled subtropical rainforest gorge on the northern rim of the Big Scrub.',
    visitor_guide_md: `While the lowland Big Scrub stretched across the rolling basalt plateau to the south, **Nightcap National Park** crowns its northern volcanic rim and preserves the continuous Gondwanan rainforest sanctuary that shares hundreds of plant and animal species with the Big Scrub.

### Highlights
Stand at the **Minyon Falls Lookout** to watch Repentance Creek plunge 100 metres over rhyolite cliffs into a misty gorge of **Bangalow Palms**, **Blackbutt**, **Brush Box**, and subtropical rainforest vines. Hike the legendary 7.5 km **Minyon Falls Loop** to descend into the cool palm jungle at the base of the falls—home to **Albert's Lyrebirds**, **Land Mullets**, and **Paradise Riflebirds**.

### Practical Tips
- **Access:** Sealed access to Minyon Falls Lookout via Repentance Creek or Minyon Falls Road (check NPWS alerts after storms).
- **Facilities:** Lookout platform, toilets, picnic tables, electric BBQs, and trailheads.`,
    facilities: ['Lookout Platform', 'Toilets', 'Picnic Area', 'BBQs', 'Trailheads', 'World Heritage Area'],
    best_seasons: 'After summer/autumn rains for thunderous waterfall flow; winter/spring for clear hiking.',
    featured_species_slugs: [
      'archontophoenix-cunninghamiana',
      'lophostemon-confertus',
      'menura-alberti',
      'ptiloris-paradiseus',
      'pitta-versicolor',
      'ornithoptera-richmondia',
      'pararistolochia-praevenosa',
      'litoria-pearsoniana',
    ],
  },
  {
    slug: 'protesters-falls-terania-creek',
    name: 'Protesters Falls & Terania Creek',
    suburb: 'The Channon / Terania Creek',
    lga: 'Lismore City Council',
    area_ha: 450.0,
    public_access: 'open',
    lat: -28.5697,
    lng: 153.3069,
    managing_agency: 'NSW National Parks & Wildlife Service (NPWS)',
    summary:
      'The birthplace of Australian rainforest conservation (1979 Terania Creek blockade)—an enchanting palm-canopy creek walk leading to a waterfall sanctuary for the Endangered Fleay’s Barred Frog.',
    visitor_guide_md: `In August 1979, local residents and conservationists stood in front of logging bulldozers at Terania Creek in the world's first direct-action rainforest conservation blockade—ultimately winning permanent protection for NSW's rainforests and laying the foundations for World Heritage listing.

### Ecological Treasure
The easy 1.4 km return walk winds beneath giant **Bangalow Palms** (*Archontophoenix cunninghamiana*), **Strangler Figs**, and mossy **Coachwoods** right beside crystal-clear Terania Creek. Because the stream is a critical breeding refuge for the Endangered **Fleay's Barred Frog** (*Mixophyes fleayi*), **swimming is strictly prohibited** at the falls to prevent chytrid fungus and sunscreen contamination.

### Practical Tips
- **Access:** 12 km north of The Channon along Terania Creek Road (unsealed final stretch, suitable for 2WD in dry conditions).
- **Facilities:** Picnic area, toilets, interpretive history panels.`,
    facilities: ['Toilets', 'Picnic Area', 'Interpretive Panels', 'Rainforest Walk'],
    best_seasons: 'Year-round; stunning after rain when the falls roar through the palm gorge.',
    featured_species_slugs: [
      'mixophyes-fleayi',
      'archontophoenix-cunninghamiana',
      'ficus-watkinsiana',
      'pitta-versicolor',
      'orthonyx-temminckii',
      'assa-darlingtoni',
    ],
  },
  {
    slug: 'wilson-nature-reserve',
    name: 'Wilson Nature Reserve',
    suburb: 'East Lismore',
    lga: 'Lismore City Council',
    area_ha: 27.0,
    public_access: 'open',
    lat: -28.8214,
    lng: 153.2974,
    managing_agency: 'NSW National Parks & Wildlife Service (NPWS)',
    summary:
      'A remarkable 27-hectare pocket of lowland subtropical and dry rainforest tucked inside East Lismore—preserving over 150 native plant species and urban koala & bird corridors.',
    visitor_guide_md: `Remarkably close to central Lismore near Southern Cross University, **Wilson Nature Reserve** is a precious urban survivor of the western edge of the Big Scrub, where moist lowland rainforest transitions into dry hoop-pine vine thicket.

### What You'll See
Despite its urban fringe location, decades of dedicated Bushcare regeneration have restored a dense multi-layered canopy of **Hoop Pines**, **Moreton Bay Figs**, **Cudgerie**, **Lilly Pillies**, and native vines—providing an essential stepping-stone corridor for **Koalas**, **Green Catbirds**, **Eastern Whipbirds**, and **Regent Bowerbirds**.`,
    facilities: ['Walking Loop', 'Street Parking', 'Interpretive Signs'],
    best_seasons: 'Autumn–Spring (Apr–Oct) for pleasant morning birdwatching walks.',
    featured_species_slugs: [
      'phascolarctos-cinereus',
      'araucaria-cunninghamii',
      'flindersia-schottiana',
      'ailuroedus-crassirostris',
      'morelia-spilota',
    ],
  },
  {
    slug: 'rotary-park-lismore',
    name: 'Rotary Park Subtropical Rainforest',
    suburb: 'Lismore',
    lga: 'Lismore City Council',
    area_ha: 11.5,
    public_access: 'open',
    lat: -28.8148,
    lng: 153.2932,
    managing_agency: 'Lismore City Council',
    summary:
      'An accessible urban Big Scrub remnant along Wilsons River tributaries in Lismore—ideal for a quick 20-minute rainforest immersion and spotting flying-foxes, brush-turkeys, and ancient figs.',
    visitor_guide_md: `Located just minutes from Lismore's CBD off Rotary Drive, **Rotary Park** protects an impressive remnant of subtropical rainforest with an easy, shaded walking loop beneath towering figs, palms, and hoop pines.

### Highlights
Rotary Park demonstrates how even small urban remnants play a critical role in wildlife corridors—sheltering **Grey-headed Flying-Foxes**, **Australian Brush-turkeys**, **Lewin's Honeyeaters**, **Noisy Pittas** (in winter), and **Carpet Pythons** basking in sunlit canopy gaps.`,
    facilities: ['Easy Walking Loop', 'Parking', 'Picnic Tables', 'Close to Lismore CBD'],
    best_seasons: 'Year-round; an easy lunch-break or morning stroll.',
    featured_species_slugs: [
      'ficus-macrophylla',
      'pteropus-poliocephalus',
      'alectura-lathami',
      'meliphaga-lewinii',
      'morelia-spilota',
    ],
  },
];
