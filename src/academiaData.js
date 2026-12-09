/**
 * Curated, source-verified academic study entries organized by discipline and subcategory.
 * Sources are open-access academic references (OpenStax, NASA Science, Stanford Encyclopedia of Philosophy).
 */

export const ACADEMIA_AREAS = [
  {
    id: 'anatomy',
    title: 'Anatomy & Physiology',
    shortTitle: 'Anatomy',
    eyebrow: 'Human biology',
    summary: 'Systems, pressures, membranes, and mechanical loops that sustain the human body.',
    sourceLabel: 'OpenStax A&P 2e',
    accentTag: '4 subcategories · 8 entries',
    subcategories: [
      {
        id: 'cardiovascular',
        title: 'Cardiovascular',
        intro: 'Pressure gradients, valve timing, and reflex loops governing blood flow.',
        entries: [
          {
            id: 'cardiac-cycle',
            title: 'The Cardiac Cycle & Valve Dynamics',
            kicker: 'Hemodynamics',
            diagram: 'cardiac-cycle',
            diagramCaption: 'Systole and diastole pressure relationship: valves open and close passively along pressure gradients.',
            paragraphs: [
              'Every heartbeat alternates between diastole (ventricular filling and relaxation) and systole (ventricular contraction and ejection). Blood always moves from higher pressure to lower pressure, so heart valves open and close passively without muscular effort of their own.',
              'At the start of ventricular systole, rising ventricular pressure slams the atrioventricular (AV) valves shut, producing the first heart sound (S1). Pressure climbs steeply during isovolumetric contraction until it exceeds aortic and pulmonary pressures, forcing the semilunar valves open for ejection. When the ventricles relax, blood briefly recoils and snaps the semilunar valves shut (S2).',
            ],
            takeaways: [
              'S1 (“lub”) marks AV valve closure at the onset of ventricular systole.',
              'S2 (“dub”) marks semilunar valve closure at the onset of ventricular diastole.',
              'Most ventricular filling (~70–80%) happens passively before the atria even contract.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §19.3 Cardiac Cycle',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle',
            },
          },
          {
            id: 'frank-starling',
            title: 'Frank–Starling Law & Cardiac Output',
            kicker: 'Preload & Output',
            paragraphs: [
              'Cardiac output (CO) equals heart rate multiplied by stroke volume (CO = HR × SV). In a resting adult, roughly 70 beats per minute at ~70 mL per beat yields about 5 liters of blood pumped every minute.',
              'The Frank–Starling mechanism balances the left and right ventricles automatically: greater venous return stretches ventricular muscle fibers (higher preload), bringing actin and myosin filaments closer to optimal overlap and generating a stronger contraction on the very next beat—even without external nerve input.',
            ],
            takeaways: [
              'CO = HR × SV; resting adult output averages ~5 L/min.',
              'Higher preload stretches sarcomeres toward optimal force generation.',
              'Automatic beat-to-beat matching prevents blood from backing up in the lungs or veins.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §19.3–19.4 Cardiac Physiology',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle',
            },
          },
          {
            id: 'baroreceptor-capillary',
            title: 'Baroreceptor Reflex & Starling Capillary Forces',
            kicker: 'Pressure Control',
            paragraphs: [
              'Stretch-sensitive baroreceptors in the carotid sinuses and aortic arch continuously monitor arterial pressure. When pressure spikes, firing increases to the medulla oblongata, boosting parasympathetic vagal tone to slow the heart and dampening sympathetic vasoconstriction.',
              'At the microvascular level, capillary fluid exchange is governed by Starling forces: capillary hydrostatic pressure pushes fluid outward into interstitial space, while plasma colloid osmotic (oncotic) pressure—driven mainly by albumin—draws fluid back in.',
            ],
            takeaways: [
              'Carotid sinus and aortic arch baroreceptors stabilize beat-to-beat arterial pressure.',
              'Hydrostatic pressure favors filtration out of capillaries; oncotic pressure favors reabsorption.',
              'Loss of plasma albumin reduces oncotic pressure and causes tissue edema.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §1. Introduction & §20 Vascular Regulation',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction',
            },
          },
        ],
      },
      {
        id: 'respiratory',
        title: 'Respiratory',
        intro: 'Mechanics of ventilation and microscopic gas diffusion across the lungs.',
        entries: [
          {
            id: 'alveolar-membrane',
            title: 'Alveolar–Capillary Gas Exchange',
            kicker: 'Diffusion Barrier',
            diagram: 'alveolus',
            diagramCaption: 'Respiratory membrane (~0.5 µm): type I pneumocyte, fused basement membrane, and capillary endothelium.',
            paragraphs: [
              'Each lung contains hundreds of millions of alveoli, creating a combined surface area of roughly 70 m² for gas exchange. The respiratory membrane separating alveolar air from capillary blood is only about 0.5 micrometers thick—composed of type I alveolar epithelial cells, a fused basement membrane, and capillary endothelium.',
              'Gas movement is purely passive diffusion driven by partial pressure gradients: oxygen moves from alveolar air (~104 mmHg) into arriving venous blood (~40 mmHg), while carbon dioxide diffuses out from blood (~45 mmHg) into the alveolus (~40 mmHg).',
            ],
            takeaways: [
              'Type I pneumocytes form ~95% of the thin gas-exchange surface.',
              'Type II pneumocytes secrete pulmonary surfactant and regenerate damaged type I cells.',
              'Alveolar macrophages patrol the lumen to clear inhaled dust and microbes.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §22.1 Respiratory Structures',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-1-organs-and-structures-of-the-respiratory-system',
            },
          },
          {
            id: 'surfactant-breathing',
            title: 'Diaphragm Mechanics & Surfactant',
            kicker: 'Ventilation',
            paragraphs: [
              'Quiet inhalation begins when the dome-shaped diaphragm contracts and flattens downward while external intercostals lift the rib cage. By Boyle’s law, expanding thoracic volume drops intrapulmonary pressure slightly below atmospheric pressure, drawing air inward.',
              'Inside each alveolus, a thin water film creates surface tension that would collapse smaller alveoli without pulmonary surfactant. Secreted by type II cells, this phospholipid-protein film lowers surface tension proportionally more in smaller alveoli, equalizing inflation across the lung.',
            ],
            takeaways: [
              'Air flows down a pressure gradient created by thoracic volume expansion (Boyle’s law).',
              'Surfactant reduces surface tension and prevents alveolar collapse (atelectasis).',
              'Quiet exhalation is mostly passive elastic recoil of the lungs and chest wall.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §22.1–22.3 Process of Breathing',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-1-organs-and-structures-of-the-respiratory-system',
            },
          },
        ],
      },
      {
        id: 'renal',
        title: 'Renal & Fluid',
        intro: 'How one million nephrons per kidney filter plasma and concentrate urine.',
        entries: [
          {
            id: 'nephron-segments',
            title: 'The Nephron & Countercurrent Multiplication',
            kicker: 'Filtration',
            diagram: 'nephron',
            diagramCaption: 'Nephron functional segments: filtration at the glomerulus, bulk reabsorption in the PCT, and concentration via the loop of Henle.',
            paragraphs: [
              'Each kidney houses roughly one million nephrons. Blood plasma—minus cells and large proteins—is filtered across fenestrated glomerular capillaries and podocytes into Bowman’s capsule. The proximal convoluted tubule (PCT) then reclaims the vast majority of filtered water, glucose, amino acids, and sodium.',
              'The loop of Henle plunges into the renal medulla to build an osmotic gradient from ~300 mOsm/kg in the cortex to ~1200 mOsm/kg deep in the medulla. Its descending limb is water-permeable while the thick ascending limb actively pumps out Na⁺ and Cl⁻ without water, enabling the collecting duct to concentrate urine under ADH control.',
            ],
            takeaways: [
              'Glomerular filtration excludes blood cells and most plasma proteins.',
              'The PCT reabsorbs ~100% of filtered glucose and amino acids under normal conditions.',
              'ADH inserts aquaporin-2 channels in the collecting duct to conserve water.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §25.4 Microscopic Anatomy of the Kidney',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/25-4-microscopic-anatomy-of-the-kidney',
            },
          },
        ],
      },
      {
        id: 'musculoskeletal',
        title: 'Musculoskeletal',
        intro: 'Contractile sarcomeres, collagen load paths, and joint stabilizers.',
        entries: [
          {
            id: 'sarcomere-sliding',
            title: 'The Sarcomere & Sliding Filament Model',
            kicker: 'Contraction',
            diagram: 'sarcomere',
            diagramCaption: 'During contraction, thin actin filaments slide inward over thick myosin filaments, narrowing the H-zone and I-band while the A-band stays constant.',
            paragraphs: [
              'A sarcomere is the repeating contractile unit of striated muscle between two Z-discs. Thin actin filaments anchor at the Z-discs, while thick myosin filaments sit centrally inside the A-band.',
              'When calcium binds troponin, tropomyosin shifts to expose myosin-binding sites on actin. Myosin heads hydrolyze ATP and pull actin toward the M-line in a cyclic cross-bridge power stroke. Neither filament physically shrinks—their increased overlap shortens the sarcomere as a whole.',
            ],
            takeaways: [
              'Z-discs move closer together; the I-band and H-zone narrow during contraction.',
              'The A-band (length of thick myosin filaments) remains constant.',
              'ATP is required both to cock the myosin head and to detach it after the power stroke.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §10.2 Skeletal Muscle',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/10-2-skeletal-muscle',
            },
          },
          {
            id: 'tendons-ligaments',
            title: 'Tendons, Ligaments & Connective Tissue',
            kicker: 'Biomechanics',
            paragraphs: [
              'Tendons transmit tensile force from muscle to bone using densely packed, parallel bundles of type I collagen maintained by tenocytes. Because they have sparse blood vessels, tendon injuries heal slowly and remodel over months.',
              'Ligaments connect bone to bone across joints, stabilizing motion and housing mechanoreceptors that inform the nervous system of joint position (proprioception). Sprains affect ligaments, whereas strains injure muscle or tendon.',
            ],
            takeaways: [
              'Tendon = muscle to bone; Ligament = bone to bone.',
              'Dense regular collagen fibers align along the primary line of mechanical tension.',
              'Low vascularity slows healing in both tendons and intra-articular ligaments like the ACL.',
            ],
            source: {
              name: 'OpenStax Anatomy & Physiology 2e · §10.2 & Connective Tissue Architecture',
              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/10-2-skeletal-muscle',
            },
          },
        ],
      },
    ],
  },

  {
    id: 'biochemistry',
    title: 'Biochemistry',
    shortTitle: 'Biochemistry',
    eyebrow: 'Molecular life',
    summary: 'Metabolic pathways, enzyme catalysis, energy coupling, and protein architecture.',
    sourceLabel: 'OpenStax Biology 2e',
    accentTag: '3 subcategories · 7 entries',
    subcategories: [
      {
        id: 'metabolism',
        title: 'Metabolism',
        intro: 'How cells harvest chemical bond energy from glucose into usable ATP.',
        entries: [
          {
            id: 'cellular-respiration',
            title: 'Glycolysis to Oxidative Phosphorylation',
            kicker: 'Bioenergetics',
            diagram: 'respiration',
            diagramCaption: 'End-to-end glucose catabolism across the cytosol and mitochondrion, coupling electron carriers to ATP synthase.',
            paragraphs: [
              'Cellular respiration extracts energy from glucose in three coupled stages. First, glycolysis in the cytosol splits one six-carbon glucose into two three-carbon pyruvate molecules, yielding a net 2 ATP and 2 NADH without requiring oxygen.',
              'In the mitochondrial matrix, pyruvate is oxidized to acetyl-CoA, feeding the citric acid cycle to generate NADH and FADH₂. Those carriers donate high-energy electrons to the inner-membrane electron transport chain, pumping protons into the intermembrane space so their return flow through ATP synthase drives the bulk of cellular ATP synthesis (~30–32 ATP total per glucose).',
            ],
            takeaways: [
              'Glycolysis takes place in the cytosol; the citric acid cycle runs in the mitochondrial matrix.',
              'Oxygen serves as the terminal electron acceptor at Complex IV, forming water.',
              'Protons flowing down their electrochemical gradient spin ATP synthase.',
            ],
            source: {
              name: 'OpenStax Biology 2e · Ch. 7 Cellular Respiration',
              url: 'https://openstax.org/books/biology-2e/pages/7-introduction',
            },
          },
          {
            id: 'citric-acid-cycle',
            title: 'The Citric Acid Cycle & Redox Balance',
            kicker: 'Mitochondrial Matrix',
            paragraphs: [
              'Each two-carbon acetyl group from acetyl-CoA condenses with four-carbon oxaloacetate to form six-carbon citrate. Over eight enzyme-catalyzed steps, two carbons leave as CO₂ and oxaloacetate is regenerated to keep the cycle turning.',
              'Rather than making large amounts of ATP directly, the cycle’s primary output is reduced coenzymes—3 NADH and 1 FADH₂ per turn (plus 1 GTP or ATP)—which carry electrons into the inner mitochondrial membrane.',
            ],
            takeaways: [
              'Two turns of the cycle process the two acetyl-CoA molecules derived from one glucose.',
              'Per turn: 3 NADH, 1 FADH₂, 1 GTP/ATP, and 2 CO₂ released.',
              'Isocitrate dehydrogenase and α-ketoglutarate dehydrogenase are key regulated checkpoints.',
            ],
            source: {
              name: 'OpenStax Biology 2e · §7.3 Oxidation of Pyruvate & Citric Acid Cycle',
              url: 'https://openstax.org/books/biology-2e/pages/7-3-oxidation-of-pyruvate-and-the-citric-acid-cycle',
            },
          },
          {
            id: 'chemiosmosis',
            title: 'Chemiosmosis & Proton-Motive Force',
            kicker: 'Oxidative Phosphorylation',
            paragraphs: [
              'As electrons cascade through Complexes I, III, and IV toward oxygen, released free energy pumps H⁺ ions from the matrix into the intermembrane space. Both the electrical voltage and pH difference across the impermeant inner membrane store energy as the proton-motive force.',
              'Protons re-enter the matrix exclusively through the F₀ channel of ATP synthase, rotating its catalytic F₁ headpiece to phosphorylate ADP into ATP. Uncoupling agents make the membrane leaky to protons, dissipating that gradient as heat instead of ATP.',
            ],
            takeaways: [
              'Oxidative phosphorylation couples redox electron flow to proton pumping.',
              'ATP synthase acts as a true rotary molecular turbine.',
              'Brown fat uses uncoupling protein (UCP1) to generate heat via non-shivering thermogenesis.',
            ],
            source: {
              name: 'OpenStax Biology 2e · §7.4 Oxidative Phosphorylation',
              url: 'https://openstax.org/books/biology-2e/pages/7-4-oxidative-phosphorylation',
            },
          },
        ],
      },
      {
        id: 'kinetics',
        title: 'Enzyme Kinetics',
        intro: 'Transition-state stabilization, saturation curves, and metabolic control.',
        entries: [
          {
            id: 'activation-energy',
            title: 'Activation Energy & Transition States',
            kicker: 'Catalysis',
            diagram: 'enzyme-energy',
            diagramCaption: 'An enzyme lowers the activation energy barrier (Ea) by stabilizing the transition state, leaving overall ΔG unchanged.',
            paragraphs: [
              'Chemical reactions require reactants to pass through a high-energy, unstable transition state before becoming products. Enzymes accelerate reactions by many orders of magnitude by binding substrates in an active site tailored to stabilize that transition state, lowering the activation energy (Ea).',
              'Crucially, an enzyme cannot alter the thermodynamics (ΔG) of a reaction or make an endergonic reaction spontaneous—it only speeds how rapidly equilibrium is approached without being consumed itself.',
            ],
            takeaways: [
              'Enzymes lower activation energy (Ea) without changing net free energy (ΔG).',
              'Induced fit molds the active site tightly around the transition state.',
              'Temperature and pH extremes disrupt weak bonds and denature the active site.',
            ],
            source: {
              name: 'OpenStax Biology 2e · §6.5 Enzymes',
              url: 'https://openstax.org/books/biology-2e/pages/6-5-enzymes',
            },
          },
          {
            id: 'allosteric-control',
            title: 'Allosteric Regulation & Feedback Inhibition',
            kicker: 'Pathway Control',
            paragraphs: [
              'Cells avoid wasting energy by tuning key pacemaker enzymes at pathway bottlenecks. Phosphofructokinase-1 (PFK-1) in glycolysis is inhibited allosterically by abundant ATP and citrate, yet activated by AMP when cellular energy runs low.',
              'In feedback inhibition, the final product of a metabolic pathway binds an allosteric site—distinct from the active site—on an early committed enzyme, shifting its conformation into an inactive state until product levels fall again.',
            ],
            takeaways: [
              'Allosteric effectors bind regulatory sites away from the catalytic active site.',
              'High ATP/citrate signals energy abundance and slows PFK-1; AMP accelerates it.',
              'Feedback inhibition prevents overproduction of pathway end-products.',
            ],
            source: {
              name: 'OpenStax Biology 2e · §7.7 Regulation of Cellular Respiration',
              url: 'https://openstax.org/books/biology-2e/pages/7-7-regulation-of-cellular-respiration',
            },
          },
        ],
      },
      {
        id: 'proteins',
        title: 'Proteins & Folding',
        intro: 'From linear amino acid chains to cooperative three-dimensional machines.',
        entries: [
          {
            id: 'protein-hierarchy',
            title: 'Four Levels of Protein Architecture',
            kicker: 'Structural Biology',
            diagram: 'protein-folding',
            diagramCaption: 'Folding funnel and structural hierarchy: primary sequence encodes secondary motifs, tertiary folds, and quaternary complexes.',
            paragraphs: [
              'A protein’s primary structure—its exact sequence of peptide-bonded amino acids—dictates how it folds. Local hydrogen bonds along the polypeptide backbone form secondary structures such as α-helices and β-pleated sheets.',
              'Side-chain (R-group) interactions—hydrophobic collapse away from water, ionic salt bridges, hydrogen bonds, and covalent disulfide bonds—sculpt the 3D tertiary fold. Multiple folded polypeptides can then assemble into quaternary complexes like hemoglobin. Rather than testing every possible shape randomly, proteins slide down an energy landscape funnel, often assisted by molecular chaperones.',
            ],
            takeaways: [
              'Primary sequence determines the final three-dimensional fold (Anfinsen’s principle).',
              'Hydrophobic side chains cluster inside the core away from water.',
              'Chaperonins shield nascent polypeptides from misfolding and aggregation.',
            ],
            source: {
              name: 'OpenStax Biology 2e · §3.4 Proteins',
              url: 'https://openstax.org/books/biology-2e/pages/7-introduction',
            },
          },
          {
            id: 'blood-buffers',
            title: 'The Bicarbonate Buffer & Hemoglobin Cooperativity',
            kicker: 'Acid–Base & Binding',
            paragraphs: [
              'Human arterial blood is buffered tightly between pH 7.35 and 7.45 by the carbonic acid–bicarbonate system (CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻). Breathing adjusts CO₂ within seconds, while the kidneys adjust bicarbonate over hours to days.',
              'Hemoglobin displays positive cooperativity across its four subunits: binding the first O₂ shifts the tetramer from a tense (T) state to a relaxed (R) state, making subsequent O₂ molecules bind much more readily and yielding its signature S-shaped dissociation curve.',
            ],
            takeaways: [
              'Each pH unit represents a tenfold shift in H⁺ concentration.',
              'Bicarbonate buffering links respiration directly to blood acid–base balance.',
              'Cooperativity lets hemoglobin load fully in the lungs and unload efficiently in tissues.',
            ],
            source: {
              name: 'OpenStax Biology 2e · §6.5 & Hemoglobin Physiology',
              url: 'https://openstax.org/books/biology-2e/pages/6-5-enzymes',
            },
          },
        ],
      },
    ],
  },

  {
    id: 'space',
    title: 'Space',
    shortTitle: 'Space',
    eyebrow: 'Astronomy & cosmos',
    summary: 'Planetary architectures, stellar life cycles, exoplanet detection, and expanding spacetime.',
    sourceLabel: 'NASA & OpenStax Astronomy 2e',
    accentTag: '4 subcategories · 6 entries',
    subcategories: [
      {
        id: 'solar-system',
        title: 'Solar System',
        intro: 'Rocky inner worlds, giant outer planets, and the orbital architecture around our Sun.',
        entries: [
          {
            id: 'solar-architecture',
            title: 'Terrestrial Worlds to Ice Giants',
            kicker: 'Planetary Science',
            diagram: 'solar-system',
            diagramCaption: 'Inner rocky planets (Mercury–Mars) inside the asteroid belt vs. gas and ice giants (Jupiter–Neptune) beyond the frost line.',
            paragraphs: [
              'Our solar system formed ~4.6 billion years ago from a rotating cloud of gas and dust. Close to the young Sun, only metals and silicate rocks could condense, producing the four compact terrestrial planets: Mercury, Venus, Earth, and Mars.',
              'Beyond the frost line—between Mars and Jupiter—water, ammonia, and methane froze into abundant ices, letting planetary cores grow massive enough to capture thick hydrogen-helium envelopes (Jupiter and Saturn) or ice-rich mantles (Uranus and Neptune).',
            ],
            takeaways: [
              '1 Astronomical Unit (AU) is the average Earth–Sun distance (~150 million km).',
              'The frost line explains why rocky planets sit close in and giant planets formed farther out.',
              'Beyond Neptune lies the Kuiper Belt, home to Pluto and icy dwarf planets.',
            ],
            source: {
              name: 'NASA Science · Our Solar System',
              url: 'https://science.nasa.gov/solar-system/',
            },
          },
          {
            id: 'orbits-rings',
            title: 'Kepler’s Orbits & Planetary Rings',
            kicker: 'Orbital Mechanics',
            paragraphs: [
              'Planets travel along ellipses with the Sun at one focus (Kepler’s first law), sweeping out equal areas in equal times so they move fastest at perihelion. Orbital period grows rapidly with distance: P² ∝ a³.',
              'Saturn’s luminous rings consist of billions of water-ice and rock fragments orbiting inside the planet’s Roche limit—the distance where tidal gravity tears apart any large moon trying to coalesce, keeping the debris spread into razor-thin sheets.',
            ],
            takeaways: [
              'Closer planets orbit faster: Mercury completes a year in just 88 Earth days.',
              'Tidal forces inside the Roche limit prevent ring particles from accreting into a moon.',
              'Venus rotates backwards (retrograde) and traps extreme heat under dense CO₂.',
            ],
            source: {
              name: 'NASA Science · Planetary Systems',
              url: 'https://science.nasa.gov/exoplanets/planetary-systems/',
            },
          },
        ],
      },
      {
        id: 'stars',
        title: 'Stellar Evolution',
        intro: 'Reading stellar lives on the Hertzsprung–Russell diagram and compact remnants.',
        entries: [
          {
            id: 'hr-diagram',
            title: 'The Hertzsprung–Russell (H–R) Diagram',
            kicker: 'Astrophysics',
            diagram: 'hr-diagram',
            diagramCaption: 'H–R diagram plotting stellar luminosity against surface temperature (decreasing left-to-right across spectral types O B A F G K M).',
            paragraphs: [
              'The H–R diagram is astronomy’s master census of stars. By plotting luminosity vertically against surface temperature horizontally (with hot blue O-type stars on the left and cool red M-type stars on the right), stars fall into distinct evolutionary neighborhoods rather than scattering randomly.',
              'About 90% of stars—including our G-type Sun—spend most of their lives on the diagonal Main Sequence fusing hydrogen into helium in their cores. When core hydrogen runs out, stars swell upward and rightward into Red Giants or Supergiants before shedding outer layers as White Dwarfs or exploding.',
            ],
            takeaways: [
              'Hotter, more massive main-sequence stars are vastly brighter and burn fuel far faster.',
              'Our Sun sits near the middle of the Main Sequence (spectral class G2V, ~5,800 K).',
              'White dwarfs sit in the bottom-left: hot surfaces, tiny radii, low total luminosity.',
            ],
            source: {
              name: 'OpenStax Astronomy 2e · §18.4 The H–R Diagram',
              url: 'https://openstax.org/books/astronomy-2e/pages/18-4-the-h-r-diagram',
            },
          },
          {
            id: 'black-holes',
            title: 'Supernovae, Neutron Stars & Black Holes',
            kicker: 'Relativity & Remnants',
            paragraphs: [
              'Stars under ~8 solar masses end quietly as carbon-oxygen white dwarfs surrounded by glowing planetary nebulae. Much heavier stars fuse elements up to iron—where fusion no longer yields energy—triggering catastrophic core collapse and a Type II supernova that seeds space with heavy elements.',
              'If the collapsed core exceeds roughly 2–3 solar masses, no known quantum pressure can halt gravity, curving spacetime into a black hole bounded by an event horizon (the Schwarzschild radius) from which not even light can escape.',
            ],
            takeaways: [
              'Heavy elements like iron, gold, and calcium are forged inside massive stars and supernovae.',
              'At the event horizon, escape velocity equals the speed of light.',
              'Distant observers see clocks slow dramatically near a black hole’s horizon.',
            ],
            source: {
              name: 'OpenStax Astronomy 2e · §24.5 Black Holes',
              url: 'https://openstax.org/books/astronomy-2e/pages/24-5-black-holes',
            },
          },
        ],
      },
      {
        id: 'exoplanets',
        title: 'Exoplanets',
        intro: 'Finding distant worlds by starlight dips and mapping habitable zones.',
        entries: [
          {
            id: 'transit-habitable',
            title: 'Transit Light Curves & Habitable Zones',
            kicker: 'Exoplanet Science',
            diagram: 'exoplanet-transit',
            diagramCaption: 'As an exoplanet crosses its host star, observed brightness dips in proportion to the planet-to-star area ratio.',
            paragraphs: [
              'Most of the thousands of confirmed exoplanets were discovered by the transit method: watching a star’s brightness dip by a tiny fraction of a percent at regular intervals as an orbiting planet passes in front of it from our line of sight.',
              'The depth of the dip reveals the planet’s radius relative to its star, while the interval gives its orbital period. Combined with stellar temperature, astronomers map whether the world lies within the habitable zone—the orbital band where surface temperatures could permit liquid water.',
            ],
            takeaways: [
              'Transit depth ∝ (planet radius / star radius)².',
              'During transit, starlight filtering through a planet’s atmosphere enables transmission spectroscopy.',
              'Cooler red dwarfs have much closer-in habitable zones than Sun-like stars.',
            ],
            source: {
              name: 'NASA Exoplanet Exploration · Exoplanets',
              url: 'https://exoplanets.nasa.gov/',
            },
          },
        ],
      },
      {
        id: 'cosmology',
        title: 'Cosmology',
        intro: 'Cosmological redshift, the Cosmic Microwave Background, and the energy budget of space.',
        entries: [
          {
            id: 'expansion-redshift',
            title: 'Expanding Space & Cosmological Redshift',
            kicker: 'The Big Bang',
            diagram: 'cosmology-redshift',
            diagramCaption: 'Expanding space stretches light waves in flight toward redder wavelengths while diluting cosmic matter density.',
            paragraphs: [
              'Distant galaxies show systematically stretched wavelengths—cosmological redshift—not merely from flying through static space, but because the fabric of space itself expands while light travels toward us. Greater redshift corresponds to earlier cosmic epochs.',
              'About 380,000 years after the Big Bang, the universe cooled enough for protons and electrons to form neutral hydrogen, releasing the Cosmic Microwave Background (CMB)—now stretched into a 2.725 K microwave glow filling all directions. Today, ordinary atomic matter makes up only ~5% of the cosmos, alongside ~27% dark matter and ~68% dark energy.',
            ],
            takeaways: [
              'A light-year is a measure of distance (~9.46 trillion km), not time.',
              'Cosmological redshift stretches photon wavelengths as space expands.',
              'Ordinary atoms account for ~5% of the universe’s mass–energy budget.',
            ],
            source: {
              name: 'NASA Science · Universe & OpenStax Astronomy 2e Ch. 29',
              url: 'https://science.nasa.gov/universe/',
            },
          },
        ],
      },
    ],
  },

  {
    id: 'philosophy',
    title: 'Philosophy',
    shortTitle: 'Philosophy',
    eyebrow: 'Inquiry & ethics',
    summary: 'How we know what we know, how we ought to live, and what constitutes mind and self.',
    sourceLabel: 'Stanford Encyclopedia of Philosophy',
    accentTag: '4 subcategories · 7 entries',
    subcategories: [
      {
        id: 'epistemology',
        title: 'Epistemology',
        intro: 'The structure of knowledge, justification, and the limits of inductive reasoning.',
        entries: [
          {
            id: 'jtb-gettier',
            title: 'Justified True Belief & Gettier Cases',
            kicker: 'Theory of Knowledge',
            diagram: 'jtb-venn',
            diagramCaption: 'Classical JTB model: knowledge lies at the intersection of belief, truth, and justification—until Gettier’s lucky-truth counterexamples.',
            paragraphs: [
              'Since Plato’s Theaetetus, philosophers have often analyzed propositional knowledge as Justified True Belief (JTB): you know that p if you believe p, p is actually true, and you have good epistemic justification for believing p.',
              'In 1963, Edmund Gettier upended that consensus with short counterexamples: imagine glancing at a stopped clock that happens to show the exact time you look. Your belief is true and reasonably justified, yet it seems too lucky to count as genuine knowledge—sparking decades of work on reliability and epistemic luck.',
            ],
            takeaways: [
              'Mere lucky guessing is true belief without justification, not knowledge.',
              'Gettier cases show JTB can hold even when truth and justification disconnect by luck.',
              'Modern responses add “no false lemmas,” safety, or epistemic virtue conditions.',
            ],
            source: {
              name: 'Stanford Encyclopedia of Philosophy · Epistemology',
              url: 'https://plato.stanford.edu/entries/epistemology/',
            },
          },
          {
            id: 'induction-reason',
            title: 'Rationalism, Empiricism & Hume’s Induction',
            kicker: 'Sources of Belief',
            paragraphs: [
              'Rationalists such as Descartes emphasize a priori reason and innate structures of thought, whereas empiricists like Locke and Hume argue that substantive knowledge of the world enters through sensory experience.',
              'David Hume exposed a subtle puzzle at the heart of science: inferring from past sunrises that the sun will rise tomorrow assumes nature stays uniform—an assumption that cannot be proven deductively without begging the question or inductively without circularity.',
            ],
            takeaways: [
              'A priori knowledge is justified independently of experience; a posteriori depends on it.',
              'Deductive validity guarantees the conclusion if premises hold; induction generalizes from cases.',
              'Karl Popper later proposed falsifiability rather than verification as science’s hallmark.',
            ],
            source: {
              name: 'Stanford Encyclopedia of Philosophy · Epistemology',
              url: 'https://plato.stanford.edu/entries/epistemology/',
            },
          },
        ],
      },
      {
        id: 'ethics',
        title: 'Ethics & Justice',
        intro: 'Competing frameworks for moral duty, consequences, and fair institutions.',
        entries: [
          {
            id: 'ethical-frameworks',
            title: 'Deontology, Consequentialism & Virtue',
            kicker: 'Normative Ethics',
            diagram: 'ethics-triad',
            diagramCaption: 'Normative ethics splits focus across the agent’s character (Virtue), the act’s duty/principle (Deontology), and its outcomes (Consequentialism).',
            paragraphs: [
              'Normative ethics offers three major lenses for evaluating action. Consequentialism—exemplified by Bentham and Mill’s utilitarianism—judges an action solely by the good or well-being of its total consequences.',
              'By contrast, Immanuel Kant’s deontology insists certain duties hold regardless of outcome: act only on maxims you could will as universal law, and always treat rational beings as ends in themselves, never merely as means. Virtue ethics (from Aristotle) shifts focus away from isolated rules to cultivating steady character traits like courage, wisdom, and justice.',
            ],
            takeaways: [
              'Consequentialism optimizes outcomes; deontology guards inviolable duties and rights.',
              'Kant’s Humanity Formula forbids using people purely as tools.',
              'Virtue ethics asks “What kind of person should I become?” rather than only “Which rule applies?”',
            ],
            source: {
              name: 'Stanford Encyclopedia · Kant’s Moral Philosophy & Consequentialism',
              url: 'https://plato.stanford.edu/entries/kant-moral/',
            },
          },
          {
            id: 'veil-of-ignorance',
            title: 'Rawls’s Veil of Ignorance',
            kicker: 'Political Philosophy',
            paragraphs: [
              'In A Theory of Justice, John Rawls asks us to design society’s ground rules from an “original position” behind a veil of ignorance: you do not know your future wealth, class, talents, health, or social standing.',
              'Not knowing whether you might land at the bottom, rational contractors would guarantee equal basic liberties for everyone and permit inequalities only when they work to the greatest benefit of the least-advantaged members (the Difference Principle).',
            ],
            takeaways: [
              'Impartiality emerges when personal bias is stripped away behind the veil.',
              'Equal basic liberties take strict priority over economic trade-offs.',
              'Fairness protects the worst-off position you could end up occupying.',
            ],
            source: {
              name: 'Stanford Encyclopedia of Philosophy · Consequentialism & Justice',
              url: 'https://plato.stanford.edu/entries/consequentialism/',
            },
          },
        ],
      },
      {
        id: 'mind',
        title: 'Mind & Identity',
        intro: 'Conscious experience, physicalism, and what persists across change.',
        entries: [
          {
            id: 'mind-body-qualia',
            title: 'Consciousness, Qualia & The Mind–Body Problem',
            kicker: 'Philosophy of Mind',
            diagram: 'mind-body',
            diagramCaption: 'Core stances on consciousness: substance dualism separates mind and matter, while physicalism and functionalism anchor experience in physical or computational organization.',
            paragraphs: [
              'How does subjective, felt experience—what it feels like to see crimson, taste salt, or feel sorrow—arise from three pounds of electrochemical brain tissue? Philosophers call these raw subjective qualities qualia, and David Chalmers termed explaining them the “hard problem of consciousness.”',
              'Descartes defended substance dualism, treating mind and body as distinct kinds of stuff. Today most philosophers explore versions of physicalism or functionalism—yet thought experiments like Frank Jackson’s Mary’s Room ask whether knowing every physical fact about color vision still leaves out what it is like to actually see red.',
            ],
            takeaways: [
              'Substance dualism struggles with the interaction problem: how non-physical mind moves physical matter.',
              'Functionalism defines mental states by their causal roles rather than hardware alone.',
              'Qualia capture the first-person, felt character of conscious experience.',
            ],
            source: {
              name: 'Stanford Encyclopedia of Philosophy · Philosophy of Mind',
              url: 'https://plato.stanford.edu/contents.html#mind',
            },
          },
        ],
      },
      {
        id: 'practical',
        title: 'Stoicism & Existentialism',
        intro: 'Ancient discipline of judgment and modern freedom in an unscripted world.',
        entries: [
          {
            id: 'dichotomy-of-control',
            title: 'The Stoic Dichotomy of Control',
            kicker: 'Ancient Practice',
            diagram: 'stoic-control',
            diagramCaption: 'Epictetus’s division: anchor tranquility in your own judgments and intentions, while meeting external events with equanimity.',
            paragraphs: [
              'Epictetus opens his Enchiridion with a stark boundary: some things are up to us—our judgments, impulses, desires, and chosen actions—while everything else (reputation, health outcomes, wealth, and other people’s opinions) is ultimately not up to us.',
              'Stoicism does not preach emotional numbness; rather, it trains attention on the inner citadel of reason and virtue so that external setbacks cannot hijack character. What disturbs us, Epictetus argued, is rarely events themselves but our judgments about them.',
            ],
            takeaways: [
              'Distinguish clearly between what depends on your agency and what does not.',
              'Virtue (wisdom, courage, justice, moderation) is the sole true good for the Stoics.',
              'Seneca and Marcus Aurelius practiced daily reflection to test judgments before reacting.',
            ],
            source: {
              name: 'Stanford Encyclopedia of Philosophy · Stoicism',
              url: 'https://plato.stanford.edu/entries/stoicism/',
            },
          },
          {
            id: 'existential-freedom',
            title: 'Existence Precedes Essence',
            kicker: 'Existentialism',
            paragraphs: [
              'Unlike a paper-cutter designed for a preset purpose before it is built, Jean-Paul Sartre argued that human beings first exist, encounter themselves in the world, and only afterward define who they are through free choices.',
              'Because no pre-written script dictates our values, existentialism pairs radical freedom with radical responsibility: fleeing that responsibility by pretending “I had no choice” is what Sartre called bad faith.',
            ],
            takeaways: [
              '“Existence precedes essence”: we author our values through lived commitment.',
              'Bad faith is self-deception that denies our own freedom of choice.',
              'Simone de Beauvoir emphasized that genuine freedom requires recognizing the freedom of others.',
            ],
            source: {
              name: 'Stanford Encyclopedia of Philosophy · Existentialism',
              url: 'https://plato.stanford.edu/entries/existentialism/',
            },
          },
        ],
      },
    ],
  },
];

export function findArea(areaId) {
  return ACADEMIA_AREAS.find((a) => a.id === areaId) || null;
}

export function findSubcategory(area, subId) {
  if (!area) return null;
  return area.subcategories.find((s) => s.id === subId) || area.subcategories[0] || null;
}
