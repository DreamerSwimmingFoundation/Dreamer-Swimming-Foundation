/* =====================================================================
   Dreamer Swimming Foundation — swimming skills and weekly tips
   Used by the Student portal (progress + tip of the week) and the Staff
   portal (coaches tick skills). English + বাংলা for every line.

   SKILLS: keep each "id" the same forever — progress is saved against it.
   To add a skill, add a new line with a new id. To retire one, delete the line
   (saved ticks for it are simply ignored).
   TIPS: general guidance only. Coaches' instructions at the pool come first.
   ===================================================================== */
window.DSF_GUIDE = {
  // program name (as on the admission form) → skill list
  skills: {
    "Novice Training": [
      { id: "nv-safety", en: "Knows the pool rules: walk on the deck, enter only when the coach says, never swim alone", bn: "পুলের নিয়ম জানে: ধারে হাঁটবে, দৌড়বে না; কোচ বললে তবেই জলে নামবে; কখনও একা সাঁতার কাটবে না" },
      { id: "nv-entry", en: "Gets in and out of the pool safely using the steps or ladder", bn: "সিঁড়ি দিয়ে নিরাপদে পুলে নামে ও ওঠে" },
      { id: "nv-face", en: "Puts the face in the water and blows bubbles", bn: "জলে মুখ ডুবিয়ে বুদবুদ ছাড়ে" },
      { id: "nv-breath", en: "Breathes in a steady rhythm at the wall (in above, out below)", bn: "দেওয়াল ধরে ছন্দে শ্বাস নেয় (ওপরে নেয়, জলের নিচে ছাড়ে)" },
      { id: "nv-float-front", en: "Floats on the front (star float) for 5 seconds", bn: "উপুড় হয়ে ৫ সেকেন্ড ভেসে থাকে (স্টার ফ্লোট)" },
      { id: "nv-float-back", en: "Floats on the back for 5 seconds", bn: "চিত হয়ে ৫ সেকেন্ড ভেসে থাকে" },
      { id: "nv-recover", en: "Stands up safely from a front float and a back float", bn: "উপুড় ও চিত হয়ে ভাসা অবস্থা থেকে নিরাপদে দাঁড়াতে পারে" },
      { id: "nv-glide", en: "Pushes off the wall and glides in a streamline", bn: "দেওয়ালে পা দিয়ে ঠেলে সোজা হয়ে (স্ট্রিমলাইন) গ্লাইড করে" },
      { id: "nv-kick", en: "Flutter kicks with a kickboard across the pool width", bn: "কিকবোর্ড নিয়ে পুলের চওড়া বরাবর পা চালায় (ফ্লাটার কিক)" },
      { id: "nv-arms", en: "Uses freestyle arm action with a kickboard", bn: "কিকবোর্ড নিয়ে ফ্রিস্টাইলের হাত চালায়" },
      { id: "nv-swim10", en: "Swims 10 metres freestyle without stopping", bn: "না থেমে ১০ মিটার ফ্রিস্টাইল সাঁতার কাটে" }
    ],
    "Semi-Advance Training": [
      { id: "sa-free25", en: "Swims 25 m freestyle, breathing to the side", bn: "পাশে শ্বাস নিয়ে ২৫ মিটার ফ্রিস্টাইল" },
      { id: "sa-bilateral", en: "Breathes every 3 strokes, to both sides", bn: "প্রতি ৩ স্ট্রোকে দু'দিকে শ্বাস নেয়" },
      { id: "sa-back25", en: "Swims 25 m backstroke", bn: "২৫ মিটার ব্যাকস্ট্রোক" },
      { id: "sa-breastkick", en: "Does the breaststroke kick with a kickboard", bn: "কিকবোর্ড নিয়ে ব্রেস্টস্ট্রোকের কিক" },
      { id: "sa-breast25", en: "Swims 25 m breaststroke with the right timing (pull, breathe, kick, glide)", bn: "ঠিক ছন্দে ২৫ মিটার ব্রেস্টস্ট্রোক (টানা, শ্বাস, কিক, গ্লাইড)" },
      { id: "sa-streamline", en: "Pushes off in a streamline with 3 kicks underwater", bn: "স্ট্রিমলাইনে ঠেলে জলের নিচে ৩টি কিক" },
      { id: "sa-tread", en: "Treads water in deep water for 1 minute", bn: "গভীর জলে ১ মিনিট ভেসে থাকে (ট্রেডিং ওয়াটার)" },
      { id: "sa-dive-sit", en: "Does a sitting dive into deep water with the coach watching", bn: "কোচের সামনে বসে থেকে গভীর জলে ডাইভ দেয়" },
      { id: "sa-50cont", en: "Swims 50 m without stopping, any stroke", bn: "যে কোনও স্ট্রোকে না থেমে ৫০ মিটার" }
    ],
    "Advance Training": [
      { id: "ad-free100", en: "Swims 100 m freestyle with good technique", bn: "ভালো কৌশলে ১০০ মিটার ফ্রিস্টাইল" },
      { id: "ad-back50", en: "Swims 50 m backstroke", bn: "৫০ মিটার ব্যাকস্ট্রোক" },
      { id: "ad-breast50", en: "Swims 50 m breaststroke", bn: "৫০ মিটার ব্রেস্টস্ট্রোক" },
      { id: "ad-flykick", en: "Does the dolphin kick on the front and the back", bn: "উপুড় ও চিত হয়ে ডলফিন কিক" },
      { id: "ad-fly25", en: "Swims 25 m butterfly", bn: "২৫ মিটার বাটারফ্লাই" },
      { id: "ad-flipturn", en: "Does a freestyle flip turn", bn: "ফ্রিস্টাইলের ফ্লিপ টার্ন" },
      { id: "ad-openturn", en: "Does an open turn with a two-hand touch (breaststroke, butterfly)", bn: "দু'হাতে ছুঁয়ে ওপেন টার্ন (ব্রেস্টস্ট্রোক, বাটারফ্লাই)" },
      { id: "ad-standing-dive", en: "Does a standing dive start in deep water", bn: "গভীর জলে দাঁড়িয়ে ডাইভ দিয়ে স্টার্ট" },
      { id: "ad-im", en: "Swims 100 m individual medley (butterfly, back, breast, free)", bn: "১০০ মিটার ইন্ডিভিজুয়াল মেডলে (বাটারফ্লাই, ব্যাক, ব্রেস্ট, ফ্রি)" },
      { id: "ad-200", en: "Swims 200 m without stopping", bn: "না থেমে ২০০ মিটার" }
    ],
    "Competitive Swimmer Training": [
      { id: "cp-warmup", en: "Does a full warm-up and cool-down without being reminded", bn: "নিজে থেকেই পুরো ওয়ার্ম-আপ ও কুল-ডাউন করে" },
      { id: "cp-blockstart", en: "Racing start from the block", bn: "ব্লক থেকে রেসিং স্টার্ট" },
      { id: "cp-backstart", en: "Backstroke start", bn: "ব্যাকস্ট্রোক স্টার্ট" },
      { id: "cp-underwater", en: "Strong underwater dolphin kicks off every start and turn (within 15 m)", bn: "প্রতিটি স্টার্ট ও টার্নের পর জোরালো আন্ডারওয়াটার ডলফিন কিক (১৫ মিটারের মধ্যে)" },
      { id: "cp-turns", en: "Legal turns and finishes for all four strokes", bn: "চারটি স্ট্রোকেই নিয়মমাফিক টার্ন ও ফিনিশ" },
      { id: "cp-clock", en: "Reads the pace clock and keeps to set intervals", bn: "পেস ক্লক দেখে নির্দিষ্ট সময় মেনে সেট করে" },
      { id: "cp-pace", en: "Holds an even pace through a main set (for example 10 × 50 m)", bn: "মূল সেটে সমান গতি ধরে রাখে (যেমন ১০ × ৫০ মিটার)" },
      { id: "cp-relay", en: "Safe, legal relay changeover", bn: "নিরাপদ ও নিয়মমাফিক রিলে বদল" },
      { id: "cp-rules", en: "Knows the stroke and turn rules that cause a disqualification", bn: "কোন স্ট্রোক ও টার্নের ভুলে বাদ পড়তে হয়, জানে" },
      { id: "cp-race", en: "Swims a timed race and records a personal best", bn: "সময় ধরে রেস করে নিজের সেরা সময় লিখে রাখে" }
    ],
    "First Aid Training": [
      { id: "fa-scene", en: "Checks that the scene is safe before helping", bn: "সাহায্য করার আগে দেখে নেয় জায়গাটা নিরাপদ কিনা" },
      { id: "fa-check", en: "Checks if the person responds and is breathing normally", bn: "মানুষটি সাড়া দিচ্ছে কিনা আর স্বাভাবিক শ্বাস নিচ্ছে কিনা দেখে" },
      { id: "fa-call", en: "Calls for help: 112 (emergency) or 108 (ambulance)", bn: "সাহায্যের জন্য ফোন করে: ১১২ (জরুরি) বা ১০৮ (অ্যাম্বুলেন্স)" },
      { id: "fa-recovery", en: "Places a breathing, unresponsive person in the recovery position", bn: "শ্বাস চলছে কিন্তু সাড়া নেই — এমন মানুষকে রিকভারি পজিশনে শোয়ায়" },
      { id: "fa-cpr", en: "Gives CPR on a training manikin (chest compressions and rescue breaths)", bn: "ট্রেনিং ম্যানিকিনে CPR দেয় (বুকে চাপ ও রেসকিউ ব্রেথ)" },
      { id: "fa-bleeding", en: "Controls bleeding with firm pressure", bn: "জোরে চেপে রক্ত পড়া বন্ধ করে" },
      { id: "fa-cramp", en: "Helps with cramps and minor injuries at the pool", bn: "পুলে ক্র্যাম্প আর ছোটখাটো চোটে সাহায্য করে" },
      { id: "fa-drowning", en: "Knows the signs of drowning (quiet, upright, head back, cannot call out)", bn: "ডুবে যাওয়ার লক্ষণ চেনে (চুপচাপ, খাড়া হয়ে থাকা, মাথা পিছনে, ডাকতে পারে না)" }
    ],
    "Lifesaving & Lifeguard Training": [
      { id: "lg-scan", en: "Scans the pool and spots a swimmer in trouble", bn: "পুলে নজর রাখে, বিপদে পড়া সাঁতারুকে চিনতে পারে" },
      { id: "lg-reach", en: "Reach and throw rescues from the side, without getting in", bn: "জলে না নেমে ধার থেকে হাত বা জিনিস বাড়িয়ে ও ছুড়ে উদ্ধার" },
      { id: "lg-entry", en: "Safe entries into the water (slide-in, stride jump)", bn: "নিরাপদে জলে নামা (স্লাইড-ইন, স্ট্রাইড জাম্প)" },
      { id: "lg-approach", en: "Approaches a casualty safely and talks to them", bn: "নিরাপদ দূরত্বে আহতের কাছে যায় ও কথা বলে ভরসা দেয়" },
      { id: "lg-tread", en: "Treads water for 3 minutes (eggbeater kick)", bn: "৩ মিনিট ট্রেডিং ওয়াটার (এগবিটার কিক)" },
      { id: "lg-tow", en: "Tows a casualty 25 m", bn: "আহতকে ২৫ মিটার টেনে আনে" },
      { id: "lg-spinal", en: "Knows the basics of a suspected spinal injury in water", bn: "জলে মেরুদণ্ডে চোট সন্দেহ হলে প্রাথমিক করণীয় জানে" },
      { id: "lg-cpr", en: "Gives CPR on a training manikin", bn: "ট্রেনিং ম্যানিকিনে CPR দেয়" },
      { id: "lg-swim200", en: "Swims 200 m without stopping", bn: "না থেমে ২০০ মিটার" },
      { id: "lg-signals", en: "Uses whistle and hand signals to communicate", bn: "বাঁশি ও হাতের ইশারায় যোগাযোগ করে" }
    ]
  },

  // which tip groups suit each program
  tipGroups: {
    "Novice Training": ["all", "safety", "novice"],
    "Semi-Advance Training": ["all", "safety", "improver"],
    "Advance Training": ["all", "safety", "improver"],
    "Competitive Swimmer Training": ["all", "safety", "improver", "competitive"],
    "First Aid Training": ["all", "safety"],
    "Lifesaving & Lifeguard Training": ["all", "safety", "improver"]
  },

  tips: [
    { g: "all", en: { t: "Arrive 10 minutes early and warm up", b: "Free-hand exercise before your batch gets the muscles and joints ready, so you swim better and are less likely to strain something.", d: "Before you get in: 10 arm circles each way, 10 shoulder rolls, 10 ankle circles on each foot." },
                bn: { t: "১০ মিনিট আগে এসে ওয়ার্ম-আপ করুন", b: "ব্যাচের আগে ফ্রি-হ্যান্ড এক্সারসাইজে পেশি আর জয়েন্ট তৈরি হয়, ফলে ভালো সাঁতার হয় আর টান লাগার ভয় কমে।", d: "জলে নামার আগে: দু'দিকে ১০ বার হাত ঘোরান, ১০ বার কাঁধ ঘোরান, প্রতি পায়ে ১০ বার গোড়ালি ঘোরান।" } },
    { g: "all", en: { t: "Eat light before you swim", b: "Finish a full meal about 1–2 hours before your batch. A small snack such as a banana is fine closer to the time. Swimming on a very full stomach feels heavy and uncomfortable.", d: "Keep a banana or a few dates in your bag for early-morning batches." },
                bn: { t: "সাঁতারের আগে হালকা খান", b: "ব্যাচের ১–২ ঘণ্টা আগে ভারী খাবার শেষ করুন। কাছাকাছি সময়ে কলার মতো হালকা কিছু খাওয়া যায়। ভরা পেটে সাঁতার কাটলে ভারী ও অস্বস্তি লাগে।", d: "ভোরের ব্যাচের জন্য ব্যাগে একটা কলা বা কয়েকটা খেজুর রাখুন।" } },
    { g: "all", en: { t: "Drink water, even in the pool", b: "You sweat while swimming even though you can't feel it. Drink water before and after the batch.", d: "Bring your own water bottle and take a few sips after the warm-up." },
                bn: { t: "পুলে থাকলেও জল খান", b: "সাঁতারের সময়ও ঘাম হয়, শুধু টের পাওয়া যায় না। ব্যাচের আগে ও পরে জল খান।", d: "নিজের জলের বোতল আনুন, ওয়ার্ম-আপের পর কয়েক চুমুক খান।" } },
    { g: "all", en: { t: "Shower before and after", b: "A quick shower before you get in keeps the pool clean for everyone. Afterwards, shower, dry your ears gently with a towel tilted to each side, and use a little moisturiser for dry skin.", d: "Pack: swimwear, towel, cap, goggles, soap, a comb and a plastic bag for wet clothes." },
                bn: { t: "আগে ও পরে স্নান করুন", b: "নামার আগে একটু স্নান করলে সবার জন্য পুল পরিষ্কার থাকে। পরে স্নান করে মাথা দু'দিকে কাত করে তোয়ালে দিয়ে আলতো করে কান মুছুন, শুকনো ত্বকে একটু ময়েশ্চারাইজার লাগান।", d: "ব্যাগে রাখুন: সুইমিং কস্টিউম, তোয়ালে, ক্যাপ, গগলস, সাবান, চিরুনি আর ভেজা জামার জন্য একটা প্লাস্টিক ব্যাগ।" } },
    { g: "all", en: { t: "Make your goggles comfortable", b: "Goggles should seal around the eyes without pressing hard — tighter is not better. Don't rub the inside of the lenses; it removes the anti-fog layer.", d: "Press the goggles on your eyes without the strap: if they stay for a second, they fit. Then adjust the strap." },
                bn: { t: "গগলস আরামদায়ক করুন", b: "গগলস চোখের চারপাশে চেপে বসবে, কিন্তু জোরে চাপ দেবে না — বেশি টাইট মানেই ভালো নয়। লেন্সের ভেতরটা ঘষবেন না, তাতে ঝাপসা না হওয়ার স্তর উঠে যায়।", d: "স্ট্র্যাপ ছাড়া গগলস চোখে চাপুন: এক সেকেন্ড আটকে থাকলে মাপ ঠিক। তারপর স্ট্র্যাপ ঠিক করুন।" } },
    { g: "safety", en: { t: "Pool safety first", b: "Walk on the pool deck, never run. Get in only when your coach says, and never swim alone — even strong swimmers can get a cramp. Tell your coach if you feel unwell.", d: "Learn where the shallow and deep ends are, and where the coach stands." },
                bn: { t: "সবার আগে পুলের নিরাপত্তা", b: "পুলের ধারে হাঁটুন, কখনও দৌড়বেন না। কোচ বললে তবেই নামুন, আর কখনও একা সাঁতার কাটবেন না — ভালো সাঁতারুরও ক্র্যাম্প হতে পারে। শরীর খারাপ লাগলে কোচকে জানান।", d: "জেনে নিন অগভীর আর গভীর দিক কোনটা, আর কোচ কোথায় থাকেন।" } },
    { g: "safety", en: { t: "If you get a cramp", b: "Stay calm. Stop, hold the wall or float on your back, and raise a hand for the coach. Gently stretch the muscle — for a calf cramp, straighten the leg and pull your toes towards you.", d: "Practise floating on your back for 10 seconds so you can rest whenever you need to." },
                bn: { t: "ক্র্যাম্প হলে", b: "শান্ত থাকুন। থেমে দেওয়াল ধরুন বা চিত হয়ে ভাসুন, কোচের জন্য হাত তুলুন। পেশিটা আলতো করে টানুন — পায়ের ডিমে হলে পা সোজা করে আঙুলগুলো নিজের দিকে টানুন।", d: "চিত হয়ে ১০ সেকেন্ড ভাসার অভ্যাস করুন, যাতে দরকার হলেই বিশ্রাম নিতে পারেন।" } },
    { g: "safety", en: { t: "Drowning is usually quiet", b: "A person in trouble often can't shout or wave: they may be upright in the water, head tilted back, mouth at the surface. Tell the coach or lifeguard at once. If you are not trained, don't jump in — reach with a pole or throw something that floats.", d: "Remember: shout for help, reach or throw, don't go." },
                bn: { t: "ডুবে যাওয়া সাধারণত নিঃশব্দে হয়", b: "বিপদে পড়া মানুষ প্রায়ই চিৎকার করতে বা হাত নাড়তে পারে না: জলে খাড়া হয়ে থাকে, মাথা পিছনে হেলানো, মুখ জলের সমান। সঙ্গে সঙ্গে কোচ বা লাইফগার্ডকে জানান। ট্রেনিং না থাকলে জলে ঝাঁপাবেন না — লাঠি বাড়িয়ে দিন বা ভাসে এমন কিছু ছুড়ে দিন।", d: "মনে রাখুন: চিৎকার করে সাহায্য ডাকুন, বাড়িয়ে দিন বা ছুড়ে দিন, নিজে নামবেন না।" } },
    { g: "novice", en: { t: "Breathe out under water", b: "Hum or blow bubbles out through your nose and mouth while your face is in the water. Then when you lift your head, you only need a quick, calm breath in — no gasping.", d: "At the wall: 10 bobs — breathe in above the water, sink down and blow bubbles, come up and repeat." },
                   bn: { t: "জলের নিচে শ্বাস ছাড়ুন", b: "মুখ জলে থাকার সময় নাক-মুখ দিয়ে গুনগুন করে বা বুদবুদ করে শ্বাস ছাড়ুন। তাহলে মাথা তুললে শুধু ছোট, শান্ত একটা শ্বাস নিলেই হবে — হাঁপাতে হবে না।", d: "দেওয়াল ধরে ১০ বার: ওপরে শ্বাস নিন, নিচে ডুবে বুদবুদ ছাড়ুন, উঠে আবার করুন।" } },
    { g: "novice", en: { t: "Relax to float", b: "Your lungs work like a balloon. Take a breath, look down, and stretch your arms and legs out like a star. A stiff, tense body sinks; a relaxed one floats.", d: "Star float holding the wall or the coach's hands, then let go for 3 seconds." },
                   bn: { t: "ঢিলে দিলে ভাসবেন", b: "ফুসফুস বেলুনের মতো কাজ করে। শ্বাস নিয়ে নিচের দিকে তাকান, হাত-পা তারার মতো ছড়িয়ে দিন। শক্ত, টানটান শরীর ডোবে; ঢিলেঢালা শরীর ভাসে।", d: "দেওয়াল বা কোচের হাত ধরে স্টার ফ্লোট, তারপর ৩ সেকেন্ড ছেড়ে দিন।" } },
    { g: "novice", en: { t: "Kick from the hips", b: "Keep the legs nearly straight and kick from the hips, not the knees. Loose ankles work like flippers. Small, quick kicks just under the surface move you best.", d: "Kickboard kicks across the width: count your kicks and try to keep the splash small." },
                   bn: { t: "কোমর থেকে পা চালান", b: "পা প্রায় সোজা রেখে কোমর থেকে চালান, হাঁটু থেকে নয়। ঢিলে গোড়ালি ফ্লিপারের মতো কাজ করে। জলের ঠিক নিচে ছোট, দ্রুত কিকেই সবচেয়ে ভালো এগোনো যায়।", d: "কিকবোর্ড নিয়ে পুলের চওড়া বরাবর কিক: কিক গুনুন, ছিটে যেন কম হয়।" } },
    { g: "improver", en: { t: "Breathe to the side, not forward", b: "In freestyle, turn your head with your body roll so one goggle stays in the water. Lifting the head forward makes the legs sink.", d: "Catch-up freestyle: one hand waits in front until the other arm comes over and touches it." },
                     bn: { t: "সামনে নয়, পাশে শ্বাস নিন", b: "ফ্রিস্টাইলে শরীরের ঘোরার সঙ্গে মাথা পাশে ঘোরান, যাতে একটা গগলস জলে থাকে। মাথা সামনে তুললে পা ডুবে যায়।", d: "ক্যাচ-আপ ফ্রিস্টাইল: একটা হাত সামনে অপেক্ষা করে, অন্য হাত ঘুরে এসে ছোঁয়ার পর চলে।" } },
    { g: "improver", en: { t: "Streamline is free speed", b: "After every push-off, squeeze your arms over your ears, stack your hands and point your toes. You are never faster than in a good streamline.", d: "Push and glide from the wall: see how far you travel before you need to kick." },
                     bn: { t: "স্ট্রিমলাইনেই বিনা পরিশ্রমে গতি", b: "প্রতিবার ঠেলে বেরোনোর পর হাত দুটো কানের ওপর চেপে রাখুন, এক হাতের ওপর আরেক হাত, পায়ের আঙুল টানটান। ভালো স্ট্রিমলাইনের চেয়ে দ্রুত আর কখনও হবেন না।", d: "দেওয়াল থেকে ঠেলে গ্লাইড: কিক না করে কতদূর যান দেখুন।" } },
    { g: "improver", en: { t: "Breaststroke: pull, breathe, kick, glide", b: "The arms pull and you breathe; then the legs kick while the arms shoot forward; then hold the glide for a moment. Rushing the glide wastes the kick.", d: "Swim one length saying “pull, breathe, kick, glide” in your head, with a 1-second glide." },
                     bn: { t: "ব্রেস্টস্ট্রোক: টানা, শ্বাস, কিক, গ্লাইড", b: "হাত টানার সময় শ্বাস নিন; তারপর হাত সামনে ছুড়ে দেওয়ার সঙ্গে পা কিক করুন; তারপর একটু গ্লাইড করুন। গ্লাইড তাড়াহুড়ো করলে কিকের জোর নষ্ট হয়।", d: "মনে মনে “টানা, শ্বাস, কিক, গ্লাইড” বলে এক লেন্থ সাঁতার, ১ সেকেন্ড গ্লাইড সহ।" } },
    { g: "competitive", en: { t: "Count your strokes", b: "Counting strokes per length shows how efficient you are. Fewer strokes at the same speed means better technique.", d: "4 × 25 m freestyle counting strokes, with easy rest between. Try to take one stroke fewer each time without slowing down." },
                        bn: { t: "স্ট্রোক গুনুন", b: "প্রতি লেন্থে কত স্ট্রোক লাগছে গুনলে বোঝা যায় আপনি কতটা দক্ষ। একই গতিতে কম স্ট্রোক মানে ভালো কৌশল।", d: "৪ × ২৫ মিটার ফ্রিস্টাইল, স্ট্রোক গুনে, মাঝে আরামে বিশ্রাম। গতি না কমিয়ে প্রতিবার একটা স্ট্রোক কম নেওয়ার চেষ্টা করুন।" } },
    { g: "competitive", en: { t: "Rest is part of training", b: "Muscles get stronger while you recover, not while you train. Sleep well — most teenagers need 8–10 hours — and tell your coach if you feel tired for many days.", d: "Write down your sleep and how you felt in training for one week, and show your coach." },
                        bn: { t: "বিশ্রামও ট্রেনিংয়ের অংশ", b: "ট্রেনিংয়ের সময় নয়, বিশ্রামের সময় পেশি শক্ত হয়। ভালো ঘুমোন — বেশিরভাগ কিশোর-কিশোরীর ৮–১০ ঘণ্টা ঘুম দরকার — আর অনেক দিন ধরে ক্লান্ত লাগলে কোচকে জানান।", d: "এক সপ্তাহ কত ঘুমোলেন আর ট্রেনিংয়ে কেমন লাগল লিখে রাখুন, কোচকে দেখান।" } }
  ]
};
