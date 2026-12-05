/* Verity Ballet Studio Tycoon — content. Students are always made-up characters. */
(function () {
const D = {};
D.STATS = ['poise', 'agility', 'flex', 'strength', 'music'];
D.STAT_NAME = { poise: 'Poise', agility: 'Agility', flex: 'Flexibility', strength: 'Strength', music: 'Musicality' };
D.STAT_ICON = { poise: '🦢', agility: '⚡', flex: '🤸', strength: '💪', music: '🎵' };
D.LEVELS = ['Preballet', 'Level I', 'Level II', 'Level III', 'Level IV', 'Level V', 'Level VI', 'Level VII', 'Level VIII'];
D.ROMAN = ['Pre', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
D.LV_REQ = [0, 7, 14, 22, 31, 41, 52, 64, 77]; // average stat needed to reach each level
D.MIN = 0.4; // real seconds per game minute at 1x

// ---- rooms, walls, walk graph and item spots all live in js/layout.js (window.VL) ----
const VL = window.VL;
['ROOMS', 'LOCKS', 'ROOM_NUM', 'ROOM_ORDER', 'NODES', 'EDGES', 'ROOM_NODE', 'MAZE_DOOR', 'LABELS', 'SPOTS', 'SEATS'].forEach(k => D[k] = VL[k]);
D.inRoom = (k, x, y) => { const R = D.ROOMS[k]; return [R.r].concat(R.more || []).some(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]); };

// ---- build spots: tap an empty spot, pay, it pops in; tap again to upgrade (5 tiers) ----
// eff keys: checkin comfort curb smile qA qB capA capB regen tuition reg merch costume show safety idle power hvac
const I = (id, room, x, y, name, base, eff, tiers, o) => Object.assign({ id, room, x, y, name, base, eff, tiers }, o || {});
D.ITEMS = [
  // outside
  I('sign', 'out', 3.2, 10.9, 'Storefront Sign', 80, { curb: 3 }, ['Cardboard Sign', 'Vinyl Banner', 'Purple Glitter Sign', 'Extra-Glitter Sign', 'Glitter Sign Visible from Space'], { art: 'sign', start: 1, note: 'The real one is purple glitter. It fell off the building once.' }),
  I('decals', 'out', 9.5, 10.5, 'Window Dancer Decals', 60, { curb: 1.5 }, ['Masking-Tape Dancer', 'White Dancer Decals', 'Glow Decals', 'Animated Decals', 'Decals That Wave Back'], { art: 'decals' }),
  I('bench_out', 'out', 13.5, 10.9, 'Sidewalk Bench', 70, { comfort: 1, curb: 1 }, ['Curb', 'Park Bench', 'Bench + Planters', 'Bench with Umbrella', 'Bench Next to a Red Carpet'], { art: 'bench' }),
  // lobby / waiting hall (Nest overhead: white chairs under a pine rail, teal chairs facing Studio A's window)
  I('kiosk1', 'lobby', 2.2, 8.0, 'Check-in Kiosk', 50, { checkin: 1 }, ['Clipboard on a Stool', 'Check-in Tablet', 'Touchscreen Kiosk', 'Kiosk with a Bow On It', 'Kiosk 3000 (Says "Bonjour")'], { art: 'kiosk', kiosk: true }),
  I('kiosk2', 'lobby', 3.4, 8.0, 'Check-in Kiosk #2', 160, { checkin: 1 }, ['Clipboard on a Stool', 'Check-in Tablet', 'Touchscreen Kiosk', 'Kiosk with a Bow On It', 'Kiosk 3000 (Says "Bonjour")'], { art: 'kiosk', kiosk: true }),
  I('kiosk3', 'lobby', 4.6, 8.0, 'Check-in Kiosk #3', 450, { checkin: 1 }, ['Clipboard on a Stool', 'Check-in Tablet', 'Touchscreen Kiosk', 'Kiosk with a Bow On It', 'Kiosk 3000 (Says "Bonjour")'], { art: 'kiosk', kiosk: true }),
  I('desk', 'lobby', 1.2, 9.2, 'Registration Table', 60, { reg: 2 }, ['Card Table', 'Pine Table + Slat Chairs', 'Big Pine Table', 'Table with Welcome Cookies', 'Grand Pine Banquet Table'], { art: 'table' }),
  I('white_chairs', 'lobby', 0.55, 6.2, 'White Chairs under the Pine Rail', 60, { comfort: 2 }, ['One Folding Chair', 'Row of White Molded Chairs', 'Chairs + Pine Rail', 'Chairs with Cushions', 'Massage Chairs (Very Serious)'], { art: 'chairs', color: '#f6f6f2', len: 3.6, axis: 'y' }),
  I('teal_chairs', 'lobby', 5.4, 6.6, 'Teal Chairs at the Viewing Window', 80, { comfort: 2, smile: 1 }, ['A Stool by a Peephole', 'Teal Chairs at the Window', 'Wood-Framed Viewing Window', 'Window + Padded Teal Chairs', 'IMAX Viewing Window'], { art: 'chairs', color: '#2fb3b0', len: 3.6, axis: 'y' }),
  I('tree', 'lobby', 3.1, 5.6, 'Rope-Wrapped Tree Column', 90, { comfort: 1, curb: 1, smile: 1 }, ['Plain Pillar', 'Rope-Wrapped Column', 'Column + Stump Table', 'Column with Fairy Lights', 'Enchanted Talking Tree'], { art: 'tree' }),
  I('mural', 'lobby', 0, 0, '1 Peter 4:10 Mural', 120, { smile: 2, curb: 1 }, ['Pencil Sketch on Mint', 'Hand-Lettered Verse', 'Verse + Watercolor Flowers', 'Full Mural with Splash Halos', 'Mural in Golden-Hour Light'], { art: 'mural', note: 'As each has received a gift, use it to serve one another, as good stewards of God\'s grace. (1 Peter 4:10)' }),
  I('merch', 'lobby', 0, 0, 'Wall Merch Rack', 100, { merch: 1 }, ['Box of T-Shirts', 'Wall Rail of Pointe-Shoe Hoodies', 'Hoodies + Ensemble Jackets', 'Rail + Wire Shelf (Totes, Sunflower)', 'Merch Rack with Its Own Spotlight'], { art: 'merch', note: 'Purple pointe-shoe hoodies, Ensemble jackets and Verity totes. Earns a little merch money all day.' }),
  I('woodsign', 'lobby', 3.6, 3.15, 'EST 2023 Wood Sign', 70, { curb: 1, smile: 1 }, ['Sticky Note', 'Round Wood Sign · EST 2023', 'Gold-Leaf Wood Sign', 'Wood Sign with a Spotlight', 'Wood Sign in a Museum Case'], { art: 'woodsign', wall: 'n' }),
  I('floorLobby', 'lobby', 0, 0, 'Entry & Waiting Hall Floor', 100, { comfort: 1.5, curb: 1, reg: 0.5 }, ['Wood-Look Plank', 'Warm Oak Plank', 'Herringbone Oak', 'Herringbone + Purple Runner', 'Marble with Gold Inlay'], { art: 'floor', note: 'Starts as sealed concrete. Nicer floors make families linger and sign up.' }),
  // hall
  I('floorHall', 'hall', 0, 0, 'Hallway Floor', 100, { smile: 1, safety: 1, merch: 0.5 }, ['Wood-Look Plank', 'Warm Oak Plank', 'Checkerboard Tile', 'Purple Runner Carpet', 'Marble with Gold Inlay'], { art: 'floor', note: 'Starts as sealed concrete. A happy hallway on the way to class.' }),
  I('coffee', 'hall', 6.7, 3.55, 'Coffee Station', 70, { regen: 2 }, ['Jar of Instant Coffee', 'Drip Coffee Maker', 'Black Espresso Machine', 'Barista Bot', 'Coffee Fountain'], { art: 'coffee', note: 'Right by the changing room. It breaks sometimes.' }),
  I('poster1', 'hall', 9.5, 3.12, 'Poster: The Nutcracker', 50, { smile: 1, show: 1 }, ['Printout', 'Framed Poster', 'Lit Frame', 'Signed by the Cast', 'Animated Poster'], { art: 'poster', wall: 'n', color: '#b3203a' }),
  I('poster2', 'hall', 13, 3.12, 'Poster: The Little Mermaid', 50, { smile: 1, show: 1 }, ['Printout', 'Framed Poster', 'Lit Frame', 'Signed by the Cast', 'Animated Poster'], { art: 'poster', wall: 'n', color: '#1e7fb8' }),
  I('poster3', 'hall', 17.5, 3.12, 'Poster: Snow White', 50, { smile: 1, show: 1 }, ['Printout', 'Framed Poster', 'Lit Frame', 'Signed by the Cast', 'Animated Poster'], { art: 'poster', wall: 'n', color: '#d6283b' }),
  I('hbench', 'hall', 20.5, 3.5, 'Long Hall Bench', 60, { comfort: 1.5 }, ['Floor', 'Long Bench', 'Cushioned Bench', 'Heated Bench', 'Bench That Hugs Back'], { art: 'bench' }),
  I('water', 'hall', 24.3, 3.5, 'Water Fountain', 60, { smile: 1, safety: 1 }, ['Garden Hose', 'Water Fountain', 'Bottle Filler', 'Sparkling Water Fountain', 'Lemonade Fountain'], { art: 'fountain' }),
  // studio A
  I('barreA1', 'studioA', 10.5, 5.35, 'Wall Barre', 60, { qA: 2 }, ['Broomstick on Two Chairs', 'Wood Barre', 'Double Wood Barre', 'Polished Maple Barre', 'Golden Barre of Destiny'], { art: 'barre', axis: 'x', len: 6, start: 0 }),
  I('mirrorA', 'studioA', 10.5, 5.08, 'Mirror Wall', 90, { qA: 2 }, ['Hand Mirror', 'One Mirror Panel', 'Full Mirror Wall', 'Spotless Mirror Wall', 'Mirror That Compliments You'], { art: 'mirror', wall: 'n', len: 7 }),
  I('barreA2', 'studioA', 14.65, 7.5, 'Wall Barre #2', 120, { qA: 1.5, capA: 1 }, ['Broomstick on Two Chairs', 'Wood Barre', 'Double Wood Barre', 'Polished Maple Barre', 'Golden Barre of Destiny'], { art: 'barre', axis: 'y', len: 4 }),
  I('marleyA', 'studioA', 11, 8.6, 'Studio A Floor', 100, { qA: 2, safety: 2, smile: 0.5 }, ['Basic Gray Marley', 'Sprung Floor + Marley', 'Black Show Floor', 'Fancy Show Floor (Gold Border)', 'Opera-House Stage Floor'], { art: 'floor', note: 'Starts as bare concrete (ouch). Every floor tier means happier feet and fewer rolled ankles.' }),
  I('speakerA', 'studioA', 7.0, 9.4, 'Studio A Speaker', 70, { qA: 1.5 }, ['Phone in a Cup', 'Black Speaker', 'Stereo', 'Surround Sound', 'Live Pianist Robot'], { art: 'speaker' }),
  I('cubbyA', 'studioA', 14.4, 9.4, 'Cubbies & Bins', 80, { capA: 2 }, ['Pile on the Floor', 'Bins', 'Cubby Shelf', 'Labeled Cubbies', 'Self-Sorting Cubbies'], { art: 'cubby' }),
  I('stoolsA', 'studioA', 13.4, 5.5, 'Portable Stools', 60, { qA: 0.5, capA: 1 }, ['The Floor', 'Wood Stools', 'Stools + Mirror Ledge', 'Padded Stools', 'Tiny Thrones'], { art: 'stools' }),
  I('lightsA', 'studioA', 10.5, 7.5, 'Truss Lights', 100, { qA: 1, smile: 1 }, ['Bare Bulb', 'LED Strips', 'Bright Linear LEDs', 'Stage Lights', 'Northern Lights Ceiling'], { art: 'lights' }),
  // studio B
  I('barreB', 'studioB', 24.65, 7.5, 'Wall Barre', 60, { qB: 2 }, ['Broomstick on Two Chairs', 'Wood Barre', 'Double Wood Barre', 'Polished Maple Barre', 'Golden Barre of Destiny'], { art: 'barre', axis: 'y', len: 4 }),
  I('mirrorB', 'studioB', 15.08, 7.5, 'Mirror Wall', 90, { qB: 2 }, ['Hand Mirror', 'One Mirror Panel', 'Full Mirror Wall', 'Spotless Mirror Wall', 'Mirror That Compliments You'], { art: 'mirror', wall: 'w', len: 4 }),
  I('portable', 'studioB', 19.5, 9.5, 'Silver Portable Barres', 90, { qB: 1.5, capB: 2 }, ['Two Chairs', 'One Portable Barre', 'Silver Double Barres', 'Barres on Wheels', 'Self-Arranging Barres'], { art: 'barre', axis: 'x', len: 3, color: '#c9ced6' }),
  I('ballrack', 'studioB', 23.6, 5.4, 'Exercise Ball Rack', 80, { qB: 1, strength: 1 }, ['One Ball', 'Wall Rack of Balls', 'Ball Rack + Bands', 'Pilates Corner', 'Ball Pit (for Science)'], { art: 'balls' }),
  I('mat', 'studioB', 22.2, 9.2, 'Blue Floor Mat', 50, { qB: 1, safety: 1 }, ['Towel', 'Blue Floor Mat', 'Stretch Mats', 'Memory-Foam Mats', 'Cloud Mat'], { art: 'mat' }),
  I('stripebench', 'studioB', 24.4, 9.5, 'Red & White Striped Bench', 60, { capB: 1, smile: 1 }, ['Crate', 'Red & White Striped Bench', 'Bench + Shelf', 'Candy-Cane Bench', 'Bench That Plays Music'], { art: 'bench', color: '#d8323c' }),
  I('marleyB', 'studioB', 20, 8.2, 'Studio B Floor', 100, { qB: 2, safety: 2, smile: 0.5 }, ['Speckled Marley + Grid Tape', 'Sprung Floor + Marley', 'Black Show Floor', 'Fancy Show Floor (Gold Border)', 'Opera-House Stage Floor'], { art: 'floor', note: 'Starts as bare concrete (ouch). Every floor tier means happier feet and fewer rolled ankles.' }),
  I('speakerB', 'studioB', 16, 9.4, 'Studio B Speaker', 70, { qB: 1.5 }, ['Phone in a Cup', 'Black Speaker', 'Stereo', 'Surround Sound', 'Live Pianist Robot'], { art: 'speaker' }),
  // changing room
  I('cubbiesC', 'changing', 6.6, 0.7, 'Dressing Cubbies', 70, { capA: 1, capB: 1 }, ['Hooks', 'Cubbies', 'Big Cubbies', 'Name-Tag Cubbies', 'Cubbies with Tiny Doors'], { art: 'cubby' }),
  I('bunmirror', 'changing', 8.4, 0.5, 'Bun Station', 60, { safety: 1, smile: 1 }, ['Phone Camera', 'Small Mirror', 'Lighted Vanity', 'Bun Station + 1,000 Bobby Pins', 'Robotic Bun Maker'], { art: 'vanity' }),
  I('ribbon', 'changing', 9.3, 1.9, 'Pointe-Ribbon Sewing Station', 90, { costume: 2 }, ['Needle & Thread', 'Sewing Kit', 'Sewing Table', 'Sewing Machine', 'Auto-Ribbon Robot'], { art: 'sewing' }),
  I('benchC', 'changing', 7.2, 2.1, 'Changing Bench', 40, { comfort: 1 }, ['Floor', 'Bench', 'Padded Bench', 'Bench with Shoe Cubbies', 'Velvet Bench'], { art: 'bench' }),
  // teacher lounge — ridiculous
  I('couch', 'lounge', 11.6, 1.7, 'Lounge Couch', 70, { regen: 2 }, ['Beanbag', 'Couch', 'Velvet Fainting Couch', 'Massage Throne', 'Floating Cloud Couch'], { art: 'couch', lounge: true }),
  I('fridge', 'lounge', 10.4, 0.5, 'Lounge Fridge', 80, { regen: 1.5 }, ['Cooler', 'Mini Fridge', 'Smoothie Bar', 'Kombucha on Tap', 'Infinite Iced Coffee Tap'], { art: 'fridge', lounge: true }),
  I('snacks', 'lounge', 12.5, 0.5, 'Snack Shelf', 60, { regen: 1.5 }, ['One Granola Bar', 'Snack Basket', 'Cereal Wall', 'Charcuterie Conveyor Belt', 'Chocolate Fountain'], { art: 'snacks', lounge: true }),
  I('tank', 'lounge', 11.5, 0.4, 'Fish Tank', 120, { regen: 1, smile: 1 }, ['Goldfish Bowl', 'Fish Tank', 'Mermaid Aquarium', 'Tiny Shark Tank', 'Aquarium with a Narwhal Named Kevin'], { art: 'tank', lounge: true }),
  I('lamp', 'lounge', 12.6, 1.6, 'Mood Lighting', 60, { regen: 1 }, ['Flashlight', 'Lamp', 'Lava Lamp', 'Disco Ball', 'Personal Aurora Borealis'], { art: 'lamp', lounge: true }),
  I('art', 'lounge', 10.15, 1.6, 'Lounge Art', 80, { regen: 1, smile: 1 }, ['Stick-Figure Drawing', 'Framed Pointe Shoe', 'Portrait of a Ballet Llama', 'Gold Statue of Mr Noah Mid-Leap', 'Hologram Mouse King'], { art: 'loungeart', lounge: true, wall: 'w' }),
  I('karaoke', 'lounge', 12.5, 2.5, 'Entertainment', 150, { regen: 1.5 }, ['Kazoo', 'Boombox', 'Karaoke Machine', 'Tiny Stage', 'Concert Pyrotechnics'], { art: 'karaoke', lounge: true }),
  I('footspa', 'lounge', 10.6, 2.5, 'Foot Care', 90, { regen: 2 }, ['Bucket of Ice', 'Foot Spa', 'Pointe-Foot Spa Deluxe', 'Hot Tub', 'Lazy River'], { art: 'footspa', lounge: true }),
  // restroom
  I('toilet1', 'restroom', 13.6, 0.6, 'Toilet', 50, { smile: 1.5 }, ['Bucket (yikes)', 'Toilet', 'Comfy Toilet', 'Heated Seat', 'Royal Throne That Plays Harp Music'], { art: 'toilet', start: 1 }),
  I('toilet2', 'restroom', 14.5, 0.6, 'Toilet #2', 80, { smile: 1.5 }, ['Bucket (yikes)', 'Toilet', 'Comfy Toilet', 'Heated Seat', 'Royal Throne That Plays Harp Music'], { art: 'toilet' }),
  I('sink', 'restroom', 13.6, 2.2, 'Sink', 50, { smile: 1, safety: 1 }, ['Water Bottle', 'Sink', 'Sink + Hand Dryer', 'Touchless Everything', 'Sink That Sings'], { art: 'sink' }),
  I('fresh', 'restroom', 14.6, 2.2, 'Air Freshener', 40, { smile: 1 }, ['Open Window', 'Air Freshener', 'Candles', 'Diffuser', 'Smells Like a Christmas Tree'], { art: 'fresh' }),
  // office
  I('odesk', 'office', 1.5, 1.2, 'Office Desk', 90, { tuition: 1 }, ['Folding Table', 'Desk', 'L-Shaped Desk', 'Standing Desk', 'Mission Control'], { art: 'odesk' }),
  I('computer', 'lobby', 0, 0, 'Front Counter Computer', 120, { reg: 2, tuition: 1 }, ['Paper Notebook', 'Laptop', 'Dual Monitors', 'Studio Software', 'Robot That Answers Emails Kindly'], { art: 'computer' }),
  I('piggy', 'lounge', 0, 0, 'Piggy Bank', 150, { idle: 1 }, ['Jar', 'Piggy Bank', 'Ceramic Pig', 'Golden Pig', 'Pig in a Tutu'], { art: 'piggy' }),
  I('panel', 'elec', 3.5, 0.6, 'Breaker Panel', 60, { power: 1 }, ['Extension Cords', 'Breaker Panel', 'Upgraded Panel', 'Surge Protector', "Tesla Coil (Don't Touch)"], { art: 'panel' }),
  I('hvac', 'mech', 5, 0.8, 'HVAC', 80, { hvac: 1, smile: 0.5 }, ['Box Fan', 'Window AC', 'HVAC Unit', 'Smart Thermostat', 'Weather Machine'], { art: 'hvac' }),
  // costume storage (the maze bursts out of here)
  I('rack1', 'storage', 16.2, 0.8, 'Costume Rack', 60, { costume: 2 }, ['Cardboard Box', 'Costume Rack', 'Double Rack', 'Rotating Rack', 'Rack That Leads Somewhere Else'], { art: 'rack', color: '#ff7fb6' }),
  I('rack2', 'storage', 18.2, 1.6, 'Costume Rack', 90, { costume: 2 }, ['Cardboard Box', 'Costume Rack', 'Double Rack', 'Rotating Rack', 'Rack That Leads Somewhere Else'], { art: 'rack', color: '#7fd0ff' }),
  I('rack3', 'storage', 21.6, 1.0, 'Costume Rack', 130, { costume: 2 }, ['Cardboard Box', 'Costume Rack', 'Double Rack', 'Rotating Rack', 'Rack That Leads Somewhere Else'], { art: 'rack', color: '#ffe07f' }),
  I('bins', 'storage', 23.8, 0.6, 'Storage Bins', 50, { costume: 1 }, ['Plastic Bag', 'Storage Bins', 'Labeled Bins', 'Color-Coded Bins', 'Bins That Hum Softly'], { art: 'bins' }),
  I('mkhead', 'storage', 17.0, 2.4, 'Mouse King Head Shelf', 200, { show: 2 }, ['Paper Mask', 'Mouse King Head', 'Bigger Mouse King Head', 'Even Bigger Head', 'Head That Winks'], { art: 'mkhead' }),
  I('snowmachine', 'storage', 23.8, 2.3, 'Snow Machine', 250, { show: 3 }, ['Paper Snowflakes', 'Snow Bag', 'Snow Machine', 'Snowstorm Machine', 'Indoor Blizzard'], { art: 'snow' }),
];
// positions come from the layout file
D.ITEMS = D.ITEMS.filter(it => !(VL.REMOVED_ITEMS || []).includes(it.id) && VL.ITEM_POS[it.id]);
D.ITEMS.forEach(it => { const p = VL.ITEM_POS[it.id]; it.room = p[0]; it.x = p[1]; it.y = p[2]; if (p[3]) Object.assign(it, p[3]); });
D.ITEM = {}; D.ITEMS.forEach(it => D.ITEM[it.id] = it);

// ---- teachers (real Verity faculty; bios from verityballet.com/about) ----
D.TEACHERS = [
  { id: 'hannah', name: 'Miss Hannah', full: 'Hannah Trulock', title: 'Co-Director', img: 'img/t-hannah.jpg', color: '#8e4fd6', hire: 0, stars: 0,
    st: { poise: 9, agility: 6, flex: 8, strength: 6, music: 7 }, spec: 'Classical & Pointe', specLv: [4, 8],
    fact: 'Started ballet at age 3 with her mom, competed at YAGP and danced featured roles with the Grand Rapids Ballet School Junior Company. Favorite title: Wesley\'s mommy.',
    quips: ['Lift from the top of your head!', 'Dance for the joy of it.', 'Passion with purpose!', 'Shoulders down, necks long.', 'Pretty feet, please!', 'Beautiful! Again, with your eyes up.', 'Breathe. Then plié.'] },
  { id: 'noah', name: 'Mr Noah', full: 'Noah Trulock', title: 'Co-Director', img: 'img/t-noah.jpg', color: '#3d6fd8', hire: 250, stars: 0,
    st: { poise: 6, agility: 9, flex: 5, strength: 8, music: 8 }, spec: 'Turns, Leaps & Partnering', specLv: [4, 8],
    fact: 'Took his first ballet step at 14, spun flags in color guard from 15, toured seven summers with world-class drum corps and danced principal roles at Dance Kaleidoscope.',
    quips: ['We do a lot of leaping, and a lot of turning.', 'Defy gravity!', 'Spot! Spot! Spot!', 'Ceiling hang record: 10 seconds. Who wants it?', 'Ballet counts as a foreign language. Plié = bend!', 'I make cameos as myself.', 'Five triples in a row? Okay...'] },
  { id: 'katie', name: 'Miss Katie', full: 'Katie Basher', title: "Preschool & Children's", img: 'img/t-katie.jpg', color: '#e2557f', hire: 500, stars: 1,
    st: { poise: 6, agility: 7, flex: 5, strength: 5, music: 8 }, spec: 'Tap & Little Ones', specLv: [0, 3],
    fact: 'Ten seasons with West Michigan Youth Ballet (Nutcracker, Cinderella, Swan Lake, Sleeping Beauty) and nine years in color guard and winter guard.',
    quips: ['Shuffle, ball, change!', 'Toe, heel, toe!', 'Class is about making new discoveries!', 'Arms up like a flag toss!', 'Tap so loud the movie theater hears you!', 'Who brought their tap shoes AND their smile?'] },
  { id: 'kennedy', name: 'Miss Kennedy', full: 'Kennedy Pfeiffle', title: "Preschool & Children's", img: 'img/t-kennedy.jpg', color: '#e08a2c', hire: 1000, stars: 1,
    st: { poise: 6, agility: 6, flex: 6, strength: 4, music: 7 }, spec: 'Preballet & Children', specLv: [0, 3],
    fact: 'Trained at Ada Dance Academy, danced four seasons with West Michigan Youth Ballet, spent a summer with Sarasota Cuban Ballet, choreographed "Pinkalicious" and is big sister to six.',
    quips: ['Freeze like a statue!', 'Tiptoe like a little mouse.', 'Big-sister energy activated!', 'Can your arms make a letter V?', 'Scarves up! Scarves down!', 'Magic feet, everybody!'] },
  { id: 'harlee', name: 'Miss Harlee', full: 'Harlee Brennan', title: 'Jr/Teen & Children\'s', img: 'img/t-harlee.jpg', color: '#1f9e8c', hire: 2500, stars: 2,
    st: { poise: 7, agility: 6, flex: 8, strength: 8, music: 7 }, spec: 'Contemporary & Strength', specLv: [3, 8],
    fact: 'Hope College grad in Dance and Exercise Science, works at Grand Rapids Ballet, danced the Dew Drop Fairy, and once directed, choreographed AND costumed a full-length Cinderella.',
    quips: ['Engage those glutes. That is exercise science!', 'Dew Drop sparkle, everyone!', 'Breathe into the stretch.', 'Mark it, then dance it.', 'Plyometrics = jump higher!', 'Improv: love it or hate it?'] },
];
D.TEACHER = {}; D.TEACHERS.forEach(t => D.TEACHER[t.id] = t);
// ---- teacher cards (gacha with earned currency only: cash or glitter; no real money) ----
D.RARITY = [
  { id: 'c', name: 'Common', color: '#9aa3ad', w: 46, mult: 1.0 },
  { id: 'u', name: 'Uncommon', color: '#38b26b', w: 30, mult: 1.15 },
  { id: 'r', name: 'Rare', color: '#3c7ee6', w: 16, mult: 1.35 },
  { id: 'e', name: 'Epic', color: '#9b4fe0', w: 6.5, mult: 1.6 },
  { id: 'l', name: 'Legendary', color: '#f0a81c', w: 1.5, mult: 2.0 },
];
D.VARIANTS = [
  { id: 'classic', r: 0, name: 'Studio Classic', bg: ['#f3eefc', '#d9c9f5'], badge: '🩰' },
  { id: 'rehearsal', r: 1, name: 'Rehearsal Mode', bg: ['#e5f7ef', '#b5e6cf'], badge: '📋' },
  { id: 'nut', r: 2, name: 'Nutcracker Season', bg: ['#ffe9e9', '#f3a7a7'], badge: '🐭' },
  { id: 'closet', r: 3, name: 'Costume Closet', bg: ['#f4e6ff', '#c79cf0'], badge: '🧥' },
  { id: 'snowstorm', r: 4, name: 'Snowstorm Legend', bg: ['#e8f4ff', '#9ccbf5'], badge: '❄️' },
];
D.CARD_TITLES = {
  hannah: ['Co-Director', 'Count It Again', 'Snow Queen Coach', 'Tutu Archivist', 'Queen of the Snowstorm'],
  noah: ['Co-Director', 'Turns & Leaps Captain', 'Battle Choreographer', 'Mouse King Wrangler', 'Ceiling Hang Champion'],
  katie: ['Tap Teacher', 'Shuffle-Ball-Change', 'Party Scene Pro', 'Flag-Toss Fashionista', 'Winter Guard Legend'],
  kennedy: ['Preballet Pro', 'Statue Game Master', 'Little Mice Leader', 'Pinkalicious Producer', 'Big Sister Supreme'],
  harlee: ['Contemporary Coach', 'Stretch Scientist', 'Dew Drop Fairy', 'Cinderella Costumer', 'Exercise-Science Sorceress'],
};
D.PACKS = [
  { id: 'basic', name: 'Studio Pack', cards: 3, cash: 250, odds: 'Common to Epic', min: 0 },
  { id: 'glitter', name: 'Glitter Pack', cards: 5, glitter: 5, odds: 'At least one Rare!', min: 2 },
];
D.CARD_LV = [0, 1, 3, 6, 10, 15, 22, 30, 40, 52, 66]; // total copies for each card level
D.TRAIN_NAMES = ['', 'Studio Regular', 'Workshop Grad', 'Summer Intensive', 'Master Class', 'Guest Artist', 'Principal', 'Legend', 'Living Legend', 'Ballet Wizard', 'Ballet Wizard+'];

// ---- class schedule (modeled on verityballet.com/classes, Studio A/B assigned) ----
// rate = made-up, rounded game tuition per month (NOT Verity's real prices); a class session collects rate/5
const R = { 30: 50, 45: 75, 60: 100, 75: 125, 90: 150 };
const t = (h, m) => h * 60 + (m || 0);
const C = (id, name, day, start, dur, room, lv, focus, o) => Object.assign({ id, name, day, start, dur, room, lv, focus, rate: R[dur] || 150 }, o || {});
D.CLASSES = [
  C('hs_pre', 'Homeschool Preballet I/II', 0, t(14), 30, 'A', [0, 0], { music: 2, poise: 1 }),
  C('hs_tap', 'Homeschool Tap', 0, t(14, 30), 30, 'B', [0, 2], { music: 2, agility: 1 }),
  C('hs_bal', 'Homeschool Ballet I/II', 0, t(15), 30, 'A', [1, 2], { poise: 2, flex: 1 }, { starter: true }),
  C('tap12', 'Tap I/II', 0, t(16, 30), 30, 'B', [1, 2], { music: 2, agility: 1 }),
  C('bal2', 'Ballet II', 0, t(16, 45), 45, 'A', [2, 2], { poise: 2, flex: 1, strength: 1 }),
  C('bal1', 'Ballet I', 0, t(17), 30, 'B', [1, 1], { poise: 2, flex: 1 }),
  C('jazz', 'Jazz I/II/III', 0, t(17, 30), 30, 'A', [1, 3], { agility: 2, music: 1 }),
  C('pre_mon', 'Preballet I/II', 0, t(17, 30), 30, 'B', [0, 0], { music: 1, poise: 1, flex: 1 }),
  C('ptap', 'Preschool Tap', 0, t(18), 30, 'B', [0, 0], { music: 2, agility: 1 }),
  C('adult_adv', 'Adult Ballet · Int/Adv', 0, t(18, 5), 45, 'A', [3, 8], { poise: 2, flex: 1 }, { adult: true, rate: 75 }),
  C('adult_intro', 'Adult Ballet · Intro', 0, t(18, 35), 45, 'B', [0, 3], { poise: 2, flex: 1 }, { adult: true, rate: 75 }),
  C('bal68', 'Ballet VI–VIII', 0, t(18, 55), 75, 'A', [6, 8], { poise: 2, strength: 1, flex: 1 }),
  C('priv_mon', 'Private Lesson', 0, t(19, 25), 30, 'B', [1, 8], { poise: 1, agility: 1, flex: 1, strength: 1, music: 1 }, { cap: 1, rate: 250, priv: true }),
  C('var68', 'Ballet Variations VI–VIII', 0, t(20, 10), 30, 'A', [6, 8], { poise: 1, music: 2 }),
  C('priv_tue', 'Private Lesson', 1, t(16), 30, 'B', [1, 8], { poise: 1, agility: 1, flex: 1, strength: 1, music: 1 }, { cap: 1, rate: 250, priv: true }),
  C('vbe_tech', 'VBE Ensemble Technique', 1, t(16, 15), 75, 'A', [1, 8], { poise: 2, strength: 1 }, { ens: true }),
  C('ss', 'Stretch & Strengthen', 1, t(17), 30, 'B', [1, 8], { flex: 2, strength: 2 }),
  C('vbe_reh', 'VBE Ensemble Rehearsal', 1, t(17, 40), 90, 'A', [0, 8], { music: 2, poise: 1 }, { ens: true, reh: true }),
  C('reh_b', 'Show Rehearsal · Studio B', 1, t(18), 90, 'B', [0, 8], { music: 1, agility: 1 }, { ens: true, reh: true }),
  C('priv_wed', 'Private Lesson', 2, t(16), 30, 'B', [1, 8], { poise: 1, agility: 1, flex: 1, strength: 1, music: 1 }, { cap: 1, rate: 250, priv: true }),
  C('pp_wed', 'Pointe Prep', 2, t(16, 30), 30, 'B', [4, 8], { strength: 2, poise: 1 }),
  C('jump', 'Jumpstart Tricks', 2, t(16, 45), 30, 'A', [1, 3], { agility: 2, strength: 1 }),
  C('pre_wed', 'Preballet I/II', 2, t(17, 15), 30, 'B', [0, 0], { music: 1, poise: 1, flex: 1 }),
  C('bal4', 'Ballet IV', 2, t(17, 15), 45, 'A', [4, 4], { poise: 2, strength: 1, flex: 1 }),
  C('itap', 'Intermediate Tap', 2, t(17, 45), 30, 'B', [5, 8], { music: 2, agility: 1 }),
  C('lyr', 'Lyrical III/IV', 2, t(18, 5), 30, 'A', [3, 4], { flex: 2, music: 1 }),
  C('tatap', 'Teen/Adult Tap', 2, t(18, 20), 30, 'B', [4, 8], { music: 2, agility: 1 }, { adult: true }),
  C('tl', 'Turns & Leaps', 2, t(18, 40), 45, 'A', [4, 8], { agility: 3, strength: 1 }),
  C('partner', 'Ballet VI–VIII & Partnering', 2, t(19, 30), 75, 'A', [6, 8], { poise: 2, strength: 2 }),
  C('priv_thu', 'Private Lesson', 3, t(15, 30), 30, 'B', [1, 8], { poise: 1, agility: 1, flex: 1, strength: 1, music: 1 }, { cap: 1, rate: 250, priv: true }),
  C('mt', 'Musical Theater', 3, t(16, 30), 30, 'A', [1, 8], { music: 2, poise: 1 }),
  C('tap34', 'Tap III/IV', 3, t(16, 30), 30, 'B', [3, 4], { music: 2, agility: 1 }),
  C('bal3', 'Ballet III', 3, t(17, 5), 45, 'A', [3, 3], { poise: 2, flex: 1, strength: 1 }),
  C('teen45', 'Teen Ballet 4A/5', 3, t(17, 5), 45, 'B', [4, 5], { poise: 2, flex: 1 }),
  C('bal12', 'Ballet I/II', 3, t(17, 55), 30, 'A', [1, 2], { poise: 2, flex: 1 }),
  C('pp_thu', 'Pointe Prep', 3, t(17, 55), 30, 'B', [4, 8], { strength: 2, poise: 1 }),
  C('tap12b', 'Tap I/II', 3, t(18, 30), 30, 'A', [1, 2], { music: 2, agility: 1 }),
  C('pointe', 'Pointe', 3, t(18, 30), 45, 'B', [5, 8], { strength: 2, poise: 2 }),
  C('contemp', 'Contemporary 4A–VIII', 3, t(19, 10), 60, 'A', [4, 8], { flex: 2, music: 1, agility: 1 }),
  C('priv_thu2', 'Private Lesson', 3, t(19, 30), 30, 'B', [1, 8], { poise: 1, agility: 1, flex: 1, strength: 1, music: 1 }, { cap: 1, rate: 250, priv: true }),
  C('priv_fri', 'Private Lesson', 4, t(16), 30, 'B', [1, 8], { poise: 1, agility: 1, flex: 1, strength: 1, music: 1 }, { cap: 1, rate: 250, priv: true }),
  C('bal68f', 'Ballet VI–VIII', 4, t(17), 90, 'A', [6, 8], { poise: 2, strength: 1, flex: 1 }),
  C('littles', 'Littles Dance Discovery', 5, t(9, 30), 45, 'A', [0, 0], { music: 2, poise: 1 }, { rate: 50 }),
  // branch-out classes you can add (Classes ▸ Add a class)
  C('scarves', 'Scarves Class', 5, t(10, 30), 30, 'B', [0, 1], { music: 2, flex: 1 }, { extra: 120, stars: 0, blurb: 'Floaty scarves, big smiles. Littles adore it.' }),
  C('letters', 'Body Letters', 5, t(10, 30), 30, 'A', [0, 2], { flex: 2, poise: 1 }, { extra: 150, stars: 0, blurb: 'Make a V! Now a T! Now spell VERITY!' }),
  C('guard', 'Color Guard Crossover', 4, t(18, 40), 45, 'A', [2, 8], { agility: 2, strength: 1 }, { extra: 300, stars: 1, blurb: 'Turns, leaps and ballet for winter guard members. Mr Noah approved.' }),
  C('ceiling', 'Ceiling Hang Conditioning', 1, t(19, 35), 30, 'B', [2, 8], { strength: 3 }, { extra: 260, stars: 1, blurb: 'Teacher record: 10 seconds. Not for the faint of heart.' }),
  C('plyo', 'Plyometrics Power Hour', 4, t(18, 30), 60, 'B', [3, 8], { strength: 2, agility: 2 }, { extra: 420, stars: 2, blurb: 'Explosive jumps and quick direction changes.' }),
  C('mice', 'Evil Mice Battle Lab', 5, t(11, 15), 45, 'A', [1, 8], { agility: 2, music: 1 }, { extra: 380, stars: 1, reh: true, blurb: 'Rehearse the rebuilt battle scene. Squeak with menace.' }),
  C('snowstorm', 'Snowstorm Leaps', 5, t(11, 15), 45, 'B', [3, 8], { agility: 2, flex: 1 }, { extra: 520, stars: 2, reh: true, blurb: 'More snowflakes than ever. We call them the Snowstorm.' }),
  C('arabian', 'Arabian Pas de Deux Lab', 4, t(19, 40), 60, 'A', [6, 8], { flex: 3, strength: 1 }, { extra: 900, stars: 3, blurb: 'Intricate lifts and jaw-dropping flexibility.' }),
  C('improv', 'Improv: Love It or Hate It', 2, t(15, 30), 30, 'A', [3, 8], { music: 2, flex: 1 }, { extra: 220, stars: 1, blurb: 'Everyone has strong feelings about improv.' }),
  C('ribbonsew', 'Pointe-Ribbon Sewing Circle', 3, t(15, 30), 30, 'A', [4, 8], { poise: 1 }, { extra: 200, stars: 1, sew: true, blurb: 'Needles, ribbons, elastics. Adds costume readiness.' }),
];
// round game prices only (1 · 2.5 · 5 steps) so nothing looks like the studio's real budget
D.NICE = []; for (let e = 1; e <= 7; e++) [1, 2.5, 5].forEach(m => D.NICE.push(m * Math.pow(10, e)));
D.nice = n => { if (n <= 0) return 0; let best = D.NICE[0]; for (const v of D.NICE) if (Math.abs(Math.log(v / n)) < Math.abs(Math.log(best / n))) best = v; return best; };
// onboarding: you start with ONE class (Homeschool Ballet I/II with Miss Hannah); every other class is added over time
D.CLASSES.forEach(c => {
  if (c.starter) { c.add = 0; c.stars = 0; return; }
  if (c.extra) { c.add = D.nice(c.extra); c.stars = c.stars || 0; return; }
  const lo = c.adult ? 2 : c.lv[0];
  const [add, st] = c.priv ? [250, 1] : lo <= 1 ? (c.room === 'A' ? [100, 0] : [250, 1]) : lo <= 3 ? [250, 1] : lo <= 5 ? [500, 2] : [1000, 3];
  c.add = add; c.stars = st;
});
D.STARTER = D.CLASSES.find(c => c.starter).id;
D.CLASS = {}; D.CLASSES.forEach(c => D.CLASS[c.id] = c);
D.DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
D.DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
D.OPEN = [t(13, 30), t(15, 30), t(15), t(15), t(15, 30), t(9)];
D.CLOSE = [t(20, 50), t(20, 15), t(20, 50), t(20, 20), t(20, 50), t(12, 15)];

// ---- seasons & shows (in-studio performances; real Verity productions) ----
D.SEASONS = [
  { id: 'nut', name: 'Nutcracker Season', show: 'The Nutcracker · Studio Preview', icon: '🐭', decor: 'nut',
    tiers: [{ n: 'Clara & the Nutcracker', add: ['Clara', 'The Nutcracker'] }, { n: 'The Party Scene', add: ['Party Kids', "Drosselmeyer's Toys"] }, { n: 'The Battle', add: ['Evil Mice', 'Soldiers', 'The Mouse King (bigger!)'] }, { n: 'The Snowstorm', add: ['Snowstorm', 'Snow Queen & King'] }, { n: 'The Full Nutcracker', add: ['Flowers', 'Dew Drop', 'The Sugar Plum Fairy'] }],
    roles: ['Party Kids', 'Evil Mice', 'Soldiers', 'The Mouse King (bigger!)', 'Snowstorm', 'Flowers', 'Dew Drop'],
    blurb: 'NYCB-inspired staging by Miss Hannah & Mr Noah: a rebuilt battle with evil mice, a bigger Mouse King, and the Snowstorm. Guest Sugar Plum: Jessica Bradt.' },
  { id: 'snow', name: 'Snow White Season', show: 'Snow White · Studio Preview', icon: '🍎', decor: 'snow',
    tiers: [{ n: 'Snow White & the Mirror', add: ['Snow White', 'Mirror Spirits'] }, { n: 'The Queen', add: ['The Queen'] }, { n: 'Into the Forest', add: ['Forest Animals'] }, { n: 'The Seven Dwarfs', add: ['Seven Dwarfs'] }, { n: 'The Full Snow White', add: ['The Prince'] }],
    roles: ['Forest Animals', 'Seven Dwarfs', 'Mirror Spirits', 'The Queen', 'Snow White', 'The Prince'],
    blurb: 'Auditions are Saturday, January 9. First we played the wrong music (they were sure it was Up). Then: Snow White!' },
  { id: 'mermaid', name: 'Little Mermaid Season', show: 'The Little Mermaid · Library Sneak Peek', icon: '🧜', decor: 'sea',
    tiers: [{ n: 'Under the Sea', add: ['The Little Mermaid', 'Fish'] }, { n: 'Sea Foam', add: ['Sea Foam'] }, { n: 'The Sea Witch', add: ['Sea Witch'] }, { n: 'The Seagulls', add: ['Seagulls'] }, { n: 'The Full Little Mermaid', add: ['The Prince'] }],
    roles: ['Fish', 'Sea Foam', 'Seagulls', 'Sea Witch', 'The Little Mermaid', 'The Prince'],
    blurb: 'A sneak peek at the Englehardt Library, then the full ballet. Dancing with a fish 🐠.' },
  { id: 'summer', name: 'Riverwalk Summer', show: 'Riverwalk Festival · Showboat Stage', icon: '☀️', decor: 'sun',
    tiers: [{ n: 'Campfire Sing-Along', add: ['Summer Campers', 'Sunflowers'] }, { n: 'Jazz Hands', add: ['Jazz Hands'] }, { n: 'Turns & Leaps', add: ['Turns & Leaps Squad'] }, { n: 'The Full Riverwalk Show', add: ['Lyrical Duet'] }],
    roles: ['Summer Campers', 'Sunflowers', 'Jazz Hands', 'Turns & Leaps Squad', 'Lyrical Duet'],
    blurb: 'Summer camp, then the Showboat Stage in downtown Lowell.' },
];
D.TOURS = [
  { id: 'library', name: 'Englehardt Library sneak peek', smiles: 120, regs: 2 },
  { id: 'maple', name: 'Maple Ridge Manor', smiles: 150, regs: 1 },
  { id: 'beacon', name: 'Beacon Hill Assisted Living (Act 2!)', smiles: 170, regs: 1 },
  { id: 'clark', name: 'Clark at Keller Lake', smiles: 150, regs: 1 },
  { id: 'fountain', name: 'Grand Haven Musical Fountain', smiles: 220, regs: 3 },
  { id: 'riverwalk', name: 'Riverwalk Showboat Stage', smiles: 260, regs: 3 },
];

// ---- made-up student names (never real students) ----
D.FIRST = ['Pip', 'Juniper', 'Wren', 'Marigold', 'Clover', 'Poppy', 'Hazel', 'Ivy', 'Fern', 'Opal', 'Pearl', 'Mabel', 'Lark', 'Daisy', 'Willa', 'Rosie', 'Tilly', 'Nova', 'Sage', 'Bea', 'Coco', 'Lulu', 'Penny', 'Dot', 'Trixie', 'Minnie', 'Birdie', 'Blossom', 'Twinkle', 'Zuzu', 'Ollie', 'Finn', 'Milo', 'Theo', 'Gus', 'Ozzie', 'Rex', 'Bram', 'Kit', 'Jasper', 'Pippa', 'Fizz', 'Maple', 'Honey', 'Bunny', 'Plum', 'Snowy', 'Sprout', 'Biscuit', 'Gigi'];
D.LAST = ['Twirlwell', 'Pliéson', 'Tiptoe', 'Leapley', 'Spinner', 'Arabesque', 'Sautéfield', 'Glissade', 'Chassé', 'Bourrée', 'Pirouette', 'Jeté', 'Relevé', 'Tendu', 'Frappé', 'Fouetté', 'Sparkle', 'Ribbon', 'Snowdrop', 'Sugarplum', 'Nutmeg', 'Gingersnap', 'Moonbeam', 'Butterworth', 'Bunhead', 'Lightfoot'];
D.WANTS = ['ballet', 'tap', 'jazz', 'preballet', 'contemporary', 'pointe', 'scarves', 'musical theater', 'turns & leaps'];
D.STUDENT_QUIPS = ['My bun fell out!', 'Is it snack time?', 'I lost my other ballet shoe.', 'Can we do scarves?', 'I can do the splits! Almost.', 'Watch my pirouette!', 'Are we doing the Snowstorm?', 'I love this class!', 'My mom is watching through the window!', 'I practiced in the kitchen!', 'Is Mr Noah doing the ceiling hang?', 'Pink tights forever.', 'I want to be the Mouse King!', 'Can I sew my ribbons?', 'Five triples? FIVE?', 'I got a sticker!', 'Plié means bend!', 'I can hear the movie next door.'];
D.PARENT_QUIPS = ['Love watching through the window!', 'Do you sell the purple hoodie in adult sizes?', 'Code VBFRIDAY still work?', 'Best kiosk in Lowell.', 'Is there coffee?', 'My kiddo talks about ballet nonstop.'];

// ---- events (rare). kind: break = something needs fixing; fun = flavor ----
D.EVENTS = [
  { id: 'coffee', kind: 'break', need: 'coffee', title: 'The coffee machine broke!', text: 'The coffee station by the changing room is making a noise like the Mouse King. Teachers recover slower.', fix: 50, fixText: 'Call the coffee whisperer', icon: '☕' },
  { id: 'toilet', kind: 'break', need: 'toilet1', title: 'Toilet trouble!', text: 'Someone flushed a whole bobby-pin collection. Smiles are dropping.', fix: 25, fixText: 'Plunge heroically', icon: '🚽' },
  { id: 'chair', kind: 'break', need: 'white_chairs', title: 'A lobby chair gave up', text: 'A parent is now sitting on the stump table. Comfort is down.', fix: 25, fixText: 'Glue it (it\'s fine)', icon: '🪑' },
  { id: 'sign', kind: 'break', need: 'sign', title: 'THE SIGN FELL OFF!', text: 'The glitter sign fell off the building. (Yes, this really happened once.) No new families can find you until it\'s back up.', fix: 100, fixText: 'Rehang the sign', icon: '🪧' },
  { id: 'kiosk', kind: 'break', need: 'kiosk1', title: 'Kiosk glitch!', text: '', fix: 0, fixText: 'Turn it off and on again', icon: '🤖', glitch: true },
  { id: 'speaker', kind: 'break', need: 'speakerA', title: 'Studio A speaker died', text: 'It went silent mid-plié. Everyone is humming. Studio A classes are less fun.', fix: 50, fixText: 'Swap the batteries', icon: '🔇' },
  { id: 'breaker', kind: 'break', need: 'panel', title: 'A breaker tripped!', text: 'Studio B lights are out. Class in the dark is spooky, not fun.', fix: 25, fixText: 'Flip the breaker', icon: '⚡' },
  { id: 'thermo', kind: 'break', need: 'hvac', title: 'Thermostat chaos', text: 'The mech room thermostat set itself to "Sahara." Everyone is melting.', fix: 50, fixText: 'Reset to 70°', icon: '🥵' },
  { id: 'injury', kind: 'student', title: 'Ouch! A rolled ankle', text: 'rolled an ankle and will sit out with an ice pack for 2 days.', icon: '🧊' },
  { id: 'absent', kind: 'student', title: 'Sniffle season', text: 'dancers are home with the sniffles today.', icon: '🤧' },
  { id: 'snowday', kind: 'student', title: 'Lake-effect snow!', text: 'Half of Lowell is shoveling. Lots of dancers absent today.', icon: '🌨️' },
  { id: 'washer', kind: 'fun', title: 'The window washer is doing ballet!', text: 'He\'s doing pliés on the storefront. A crowd from the movie theater stops to watch. New families heard about you!', icon: '🧽' },
  { id: 'firstlook', kind: 'fun', title: "Lowell's First Look stopped by", text: 'A local photographer took pictures for "Scenes from Lowell." Everyone is famous now.', icon: '📸' },
  { id: 'review', kind: 'fun', title: 'A 5-star review!', text: '"If you liked that pun, give them a twirl." Smiles all around.', icon: '⭐' },
  { id: 'ceilinghang', kind: 'fun', title: 'Ceiling Hang Challenge!', text: 'A dancer is going for Mr Noah\'s 10-second record...', icon: '🧗' },
  { id: 'bun', kind: 'fun', title: 'Bun emergency!', text: 'Bun emergency in the changing room! 200 bobby pins deployed.', icon: '💇' },
  { id: 'gqt', kind: 'fun', title: 'Movie crowd next door', text: 'People leaving GQT Ada-Lowell 5 peek in the windows and grab a schedule.', icon: '🎬' },
  { id: 'vbfriday', kind: 'fun', title: 'VBFRIDAY!', text: 'Buy 2, get one free. The merch shelf is swarmed.', icon: '🛍️' },
];
D.KIOSK_GLITCHES = ['checked everyone in as "Sugar Plum Fairy."', 'only speaks French now. "Bonjour, petit rat!"', 'printed a 40-foot receipt. It\'s wrapped around the tree column.', 'thinks it\'s 1987 and is playing synth-pop.', 'asked a dad for the password to the Mouse King\'s lair.', 'is doing a pirouette and will not stop.', 'renamed every class "Snowstorm."', 'is asking each dancer to rate its tutu.'];

// ---- costume maze surprises ----
D.SURPRISES = [
  { icon: '🐭', t: 'A Mouse King head says "hello." You did not expect it to talk.', cash: 30 },
  { icon: '🦝', t: 'A raccoon in a tiara is napping in the tutus. She looks happy. Let her be.', smiles: 25 },
  { icon: '🚪', t: 'A tiny door. Behind it: a smaller door. Behind THAT: a lost ballet shoe!', costume: 6 },
  { icon: '📦', t: 'A box labeled DO NOT OPEN. Inside: a box labeled SERIOUSLY. Inside that: $50.', cash: 50 },
  { icon: '❄️', t: 'It is snowing in here. Only in this aisle. The Snowstorm approves.', costume: 5 },
  { icon: '🎩', t: 'A top hat that whispers "five, six, seven, eight."', smiles: 20 },
  { icon: '🐟', t: 'A fish costume from The Little Mermaid winks at you.', costume: 5 },
  { icon: '🍎', t: 'A shiny apple. A note says: "Snow White props, do NOT eat."', glitter: 1 },
  { icon: '🌀', t: 'This rack spins on its own. You come out the other side 3 seconds younger.', smiles: 15 },
  { icon: '🧦', t: 'Every left pink tight that ever went missing. All of them.', costume: 8 },
  { icon: '💎', t: 'A tiara sparkles so hard it gives you glitter.', glitter: 2 },
  { icon: '🎻', t: 'A music box plays a tune nobody has ever heard before (definitely not copyrighted).', smiles: 20 },
  { icon: '🪞', t: 'A mirror that shows you doing a perfect arabesque.', smiles: 30 },
  { icon: '🧵', t: 'A spool of pointe ribbon long enough to wrap Lowell.', costume: 7 },
  { icon: '🦒', t: 'A giraffe costume. Nobody remembers a giraffe ballet. Spooky.', cash: 40 },
  { icon: '🍪', t: 'A cookie from the 2023 opening day. Still crispy?!', smiles: 10 },
  { icon: '🦵', t: 'A pair of giant fuzzy gray costume legs with tiny hoof boots. They tap-danced away.', smiles: 30, costume: 4 },
  { icon: '🌻', t: 'A sunflower taller than the ceiling. It escaped from the mural.', smiles: 25 },
  { icon: '👑', t: 'The SPARE Mouse King crown. It\'s bigger than the real one.', costume: 10 },
  { icon: '🐉', t: 'A paper dragon from someone\'s homeschool kit. It roars politely.', cash: 25 },
  { icon: '🕰️', t: 'A clock that says "Rehearsal is ALWAYS in 5 minutes."', glitter: 1 },
];

// ---- goals (guided first session) ----
D.GOALS = [ // the onboarding path: one class + Miss Hannah, then grow
  { id: 'kiosk', t: 'Build a Check-in Kiosk in the lobby', r: 50 },
  { id: 'enroll3', t: 'Register 3 new dancers', r: 100 },
  { id: 'teach', t: 'Watch Miss Hannah teach her first class', r: 100 },
  { id: 'barre', t: 'Build a Wall Barre in Studio A', r: 50 },
  { id: 'floorA', t: 'Lay Basic Marley over the concrete in Studio A', r: 100 },
  { id: 'addclass', t: 'Add a second class (🗓️ Classes ▸ Add a class)', r: 100 },
  { id: 'hire', t: 'Hire Mr Noah (👩‍🏫 Teachers)', r: 250 },
  { id: 'smiles150', t: 'Collect 150 smiles to reach studio ★2', r: 100 },
  { id: 'couch', t: 'Open the Teacher Lounge and add a couch', r: 250 },
  { id: 'floorLobby', t: 'Put a real floor in the Entry & Waiting Hall', r: 100 },
  { id: 'pack', t: 'Open your first Teacher Card pack (🃏)', r: 100 },
  { id: 'classes5', t: 'Grow the schedule to 5 classes', r: 250 },
  { id: 'show', t: 'Perform the first little show', r: 250 },
  { id: 'studioB', t: 'Unlock Studio B', r: 250 },
  { id: 'hire3', t: 'Grow the faculty to 3 teachers', r: 250 },
  { id: 'master', t: 'Master a show (★★) to add new scenes', r: 500 },
  { id: 'glitter', t: 'Upgrade the sign to Purple Glitter', r: 250 },
  { id: 'promote', t: 'Promote a dancer to a new level', r: 250 },
  { id: 'maze', t: 'Explore the Costume Storage maze', r: 250 },
  { id: 'classes10', t: 'Grow the schedule to 10 classes', r: 500 },
  { id: 'students15', t: 'Grow to 15 dancers', r: 500 },
  { id: 'smiles2000', t: 'Collect 2,000 smiles', r: 500 },
];
D.ACH = [
  { id: 'firstplie', t: 'First Plié', d: 'Finish your first class.', i: '🩰' },
  { id: 'kiosk3', t: 'Kiosk Commander', d: 'Build all three kiosks.', i: '🤖' },
  { id: 'signfix', t: 'Sign Still Attached', d: 'Rehang the fallen sign.', i: '🪧' },
  { id: 'space', t: 'Visible from Space', d: 'Max out the glitter sign.', i: '🛰️' },
  { id: 'lounge3', t: 'Lounge Lizard', d: 'Every lounge item at tier 3+.', i: '🛋️' },
  { id: 'kevin', t: 'Meet Kevin', d: 'Get the narwhal aquarium.', i: '🐋' },
  { id: 'show1', t: 'Curtain Up', d: 'Perform a show.', i: '🎭' },
  { id: 'show3', t: 'Standing Ovation', d: 'Earn 3 stars on a show.', i: '🌟' },
  { id: 'mk', t: 'Mouse King Sized', d: 'Perform The Nutcracker preview.', i: '🐭' },
  { id: 'lv4', t: 'Pointe Ready', d: 'A dancer reaches Level IV.', i: '🎀' },
  { id: 'lv8', t: 'Level VIII!', d: 'A dancer reaches Level VIII.', i: '👑' },
  { id: 'full20', t: 'Full House', d: 'Have 20 dancers.', i: '🏠' },
  { id: 'full40', t: 'Bursting at the Barres', d: 'Have 40 dancers.', i: '🎪' },
  { id: 'allteach', t: 'The Whole Faculty', d: 'Hire all five teachers.', i: '👩‍🏫' },
  { id: 'maze1', t: 'Costume Cartographer', d: 'Find the way out of the costume maze.', i: '🗺️' },
  { id: 'surprise10', t: 'Curiouser', d: 'Find 10 maze surprises.', i: '🌀' },
  { id: 'tour', t: 'On Tour', d: 'Do a community tour performance.', i: '🚐' },
  { id: 'hang11', t: '11 Seconds', d: 'Witness the ceiling-hang record fall.', i: '🧗' },
  { id: 'smiles10k', t: 'Ten Thousand Smiles', d: 'Collect 10,000 smiles.', i: '😊' },
  { id: 'rich', t: 'Tuition Tycoon', d: 'Hold $10,000 at once.', i: '💰' },
];
D.STAR_SMILES = [0, 150, 1000, 4000, 12000, 40000];

window.VD = D;
})();
