import {
  AnatomyQuizQuestion,
  BodySystemId,
  BodySystemInfo,
  GradeBand,
  GradeBandMeta,
  OrganInfo
} from './types';

export const GRADE_BANDS: Record<GradeBand, GradeBandMeta> = {
  g1_3: {
    id: 'g1_3',
    label: 'Grades 1–3 · Young Explorers',
    shortLabel: 'Gr 1–3',
    readingLevel: 'Simple words & everyday analogies',
    rangeLabel: 'Grades 1–3'
  },
  g4_6: {
    id: 'g4_6',
    label: 'Grades 4–6 · Junior Scientists',
    shortLabel: 'Gr 4–6',
    readingLevel: 'Clear concepts & core science terms',
    rangeLabel: 'Grades 4–6'
  },
  g7_9: {
    id: 'g7_9',
    label: 'Grades 7–9 · Middle School Biology',
    shortLabel: 'Gr 7–9',
    readingLevel: 'Physiology, tissues & system links',
    rangeLabel: 'Grades 7–9'
  },
  g10_12: {
    id: 'g10_12',
    label: 'Grades 10–12 · Advanced Anatomy',
    shortLabel: 'Gr 10–12',
    readingLevel: 'Detailed cellular & anatomical science',
    rangeLabel: 'Grades 10–12'
  }
};

export function resolveGradeBand(gradeInput?: string | null): GradeBand {
  const numMatch = String(gradeInput || 'Grade 8').match(/\d+/);
  const gradeNum = numMatch ? parseInt(numMatch[0], 10) : 8;
  if (gradeNum <= 3) return 'g1_3';
  if (gradeNum <= 6) return 'g4_6';
  if (gradeNum <= 9) return 'g7_9';
  return 'g10_12';
}

export const BODY_SYSTEMS: BodySystemInfo[] = [
  {
    id: 'skeletal',
    name: 'Skeletal System',
    shortName: 'Skeletal',
    accentHex: '#475569',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    softBgClass: 'bg-slate-50',
    textClass: 'text-slate-700',
    borderClass: 'border-slate-300',
    keyRole: 'Support, protection, movement levers, and mineral storage',
    primaryOrganId: 'ribcage',
    summaryByBand: {
      g1_3: 'Your bones are the strong frame inside your body that helps you stand tall and keeps soft parts safe.',
      g4_6: 'The skeletal system has 206 adult bones that give your body shape, protect organs, and help you move.',
      g7_9: 'Bones, cartilage, and joints form a dynamic framework that protects organs, stores calcium, and produces blood cells in marrow.',
      g10_12: 'The axial and appendicular skeleton provides structural leverage, mechanical organ protection, calcium-phosphate homeostasis, and hematopoiesis in red bone marrow.'
    }
  },
  {
    id: 'muscular',
    name: 'Muscular System',
    shortName: 'Muscular',
    accentHex: '#DB2777',
    badgeClass: 'bg-pink-50 text-pink-800 border-pink-200',
    softBgClass: 'bg-pink-50/70',
    textClass: 'text-pink-700',
    borderClass: 'border-pink-200',
    keyRole: 'Movement, posture, joint stability, and heat generation',
    primaryOrganId: 'pectorals',
    summaryByBand: {
      g1_3: 'Muscles pull on your bones so you can run, jump, smile, and pick up your backpack.',
      g4_6: 'Over 600 muscles work in pairs by pulling and relaxing to move every part of your body and keep you warm.',
      g7_9: 'Skeletal, smooth, and cardiac muscles contract using ATP energy to produce movement, stabilize joints, and maintain body temperature.',
      g10_12: 'Sarcomere-based actin-myosin cross-bridge cycling converts chemical energy (ATP) into force across voluntary skeletal, involuntary smooth, and cardiac muscle tissues.'
    }
  },
  {
    id: 'nervous',
    name: 'Nervous System',
    shortName: 'Nervous',
    accentHex: '#7C3AED',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    softBgClass: 'bg-violet-50/70',
    textClass: 'text-violet-700',
    borderClass: 'border-violet-200',
    keyRole: 'Control center, sensing, thinking, memory, and reflexes',
    primaryOrganId: 'brain',
    summaryByBand: {
      g1_3: 'Your brain and nerves are like a super-fast message team that helps you think, feel, move, and learn.',
      g4_6: 'The brain, spinal cord, and nerves send fast electrical signals everywhere in your body to control actions and senses.',
      g7_9: 'The central and peripheral nervous systems process sensory input, coordinate voluntary and involuntary responses, and store memory via neural networks.',
      g10_12: 'Neurons transmit action potentials and synaptic neurotransmitter signals across CNS and PNS pathways to govern cognition, homeostasis, and rapid motor control.'
    }
  },
  {
    id: 'digestive',
    name: 'Digestive System',
    shortName: 'Digestive',
    accentHex: '#D97706',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    softBgClass: 'bg-amber-50/70',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    keyRole: 'Breaks down food, absorbs nutrients, and removes solid waste',
    primaryOrganId: 'stomach',
    summaryByBand: {
      g1_3: 'This system turns the food you eat into tiny pieces of energy so your body can grow and play.',
      g4_6: 'The digestive tract breaks food down using chewing, stomach acid, and juices so nutrients enter your blood.',
      g7_9: 'Mechanical and chemical digestion along the GI tract works with the liver, gallbladder, and pancreas to absorb nutrients and water.',
      g10_12: 'Coordinated peristalsis, enzymatic hydrolysis, bile emulsification, and brush-border absorption convert macromolecules into absorbable monomers.'
    }
  },
  {
    id: 'respiratory',
    name: 'Respiratory System',
    shortName: 'Respiratory',
    accentHex: '#0891B2',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    softBgClass: 'bg-cyan-50/70',
    textClass: 'text-cyan-700',
    borderClass: 'border-cyan-200',
    keyRole: 'Brings oxygen into the body and removes carbon dioxide',
    primaryOrganId: 'lungs_left',
    summaryByBand: {
      g1_3: 'Every breath brings fresh air into your lungs and lets out air your body does not need anymore.',
      g4_6: 'Your nose, windpipe, lungs, and diaphragm team up to pull oxygen into your blood and breathe out carbon dioxide.',
      g7_9: 'Pressure changes driven by the diaphragm ventilate alveoli, where oxygen diffuses into capillaries and carbon dioxide exits.',
      g10_12: 'Ventilation–perfusion coupling across the thin alveolar-capillary membrane enables passive gas diffusion following partial-pressure gradients and supports acid-base balance.'
    }
  },
  {
    id: 'circulatory',
    name: 'Circulatory System',
    shortName: 'Circulatory',
    accentHex: '#2563EB',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    softBgClass: 'bg-blue-50/70',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-200',
    keyRole: 'Pumps blood to carry oxygen, nutrients, and immune cells',
    primaryOrganId: 'heart',
    summaryByBand: {
      g1_3: 'Your heart pumps blood through tubes all over your body like a friendly delivery truck bringing food and air.',
      g4_6: 'The heart, arteries, and veins move blood in a big loop to deliver oxygen and nutrients and carry away waste.',
      g7_9: 'A four-chambered heart drives separate pulmonary and systemic loops through arteries, capillaries, and veins to maintain homeostasis.',
      g10_12: 'Dual-circuit hemodynamics balance cardiac output, vascular resistance, and capillary exchange to perfuse tissues with oxygenated blood, hormones, and leukocytes.'
    }
  },
  {
    id: 'urinary',
    name: 'Urinary System',
    shortName: 'Urinary',
    accentHex: '#0D9488',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    softBgClass: 'bg-teal-50/70',
    textClass: 'text-teal-700',
    borderClass: 'border-teal-200',
    keyRole: 'Filters blood, balances water and salts, and removes liquid waste',
    primaryOrganId: 'kidneys',
    summaryByBand: {
      g1_3: 'Your kidneys clean your blood like tiny filters and send extra water out of your body as pee.',
      g4_6: 'The kidneys filter waste from blood to make urine, which travels down tubes to wait in the bladder.',
      g7_9: 'Kidneys regulate blood volume, salts, and waste removal through millions of nephrons, storing urine in the muscular bladder.',
      g10_12: 'Glomerular filtration, tubular reabsorption, and secretion in nephrons maintain fluid-electrolyte balance, blood pressure (RAAS), and acid-base homeostasis.'
    }
  }
];

export const BODY_SYSTEM_MAP: Record<BodySystemId, BodySystemInfo> = BODY_SYSTEMS.reduce(
  (acc, sys) => {
    acc[sys.id] = sys;
    return acc;
  },
  {} as Record<BodySystemId, BodySystemInfo>
);

export const HUMAN_ORGANS: OrganInfo[] = [
  // NERVOUS SYSTEM
  {
    id: 'brain',
    name: 'Brain',
    latinName: 'Encephalon',
    system: 'nervous',
    relatedSystems: ['circulatory', 'skeletal', 'muscular'],
    relatedOrganIds: ['spinal_cord', 'skull', 'heart'],
    searchKeywords: ['head', 'think', 'memory', 'mind', 'cerebrum', 'cerebellum', 'neurons', 'control'],
    labelAnchor: [0.06, 1.82, 0.08],
    cameraTarget: [0, 1.78, 0],
    cameraPosition: [0.22, 1.84, 0.92],
    accentColor: '#7C3AED',
    gradeContent: {
      g1_3: {
        summary: 'Your brain is the boss inside your head that helps you think, learn, feel happy, and move.',
        mainFunctions: ['Helps you think, read, and remember stories', 'Tells your legs and arms when to move', 'Understands what you see, hear, smell, and touch'],
        howItWorks: 'Your brain sends super-fast tiny messages down your back to every part of your body—faster than a race car!',
        locationNote: 'Safely inside your hard skull at the very top of your body.',
        scientificFacts: ['Your brain keeps working even while you sleep and dream.', 'It feels soft like firm jelly, so your skull works like a built-in bike helmet.', 'It weighs about the same as a big pineapple or a bottle of water.'],
        keyTerms: ['Skull', 'Thinking', 'Messages', 'Senses']
      },
      g4_6: {
        summary: 'The control center of the nervous system, processing senses, movement, emotions, and memories.',
        mainFunctions: ['Controls voluntary actions like writing and running', 'Processes information from all five senses', 'Manages automatic jobs like breathing and blinking'],
        howItWorks: 'Billions of nerve cells called neurons pass rapid electrical signals across the brain. The cerebrum handles thinking, the cerebellum balances you, and the brainstem controls breathing and heart rate.',
        locationNote: 'Protected inside the cranial cavity of the skull, cushioned by fluid.',
        scientificFacts: ['It uses about 20% of your body’s energy even though it is only about 2% of your weight.', 'The cerebrum is wrinkled with folds to fit more brain tissue inside your head.', 'Left and right halves communicate through a thick bridge of nerve fibers.'],
        keyTerms: ['Neuron', 'Cerebrum', 'Cerebellum', 'Brainstem']
      },
      g7_9: {
        summary: 'Complex central organ composed of cerebrum, cerebellum, and brainstem directing homeostasis and cognition.',
        mainFunctions: ['Integrates sensory input and coordinates motor output', 'Stores short-term and long-term memories', 'Regulates vital autonomic functions via the brainstem and hypothalamus'],
        howItWorks: 'Roughly 86 billion neurons communicate via electrical action potentials and chemical neurotransmitters across synapses. Specialized lobes govern vision (occipital), hearing (temporal), touch (parietal), and planning (frontal).',
        locationNote: 'Inside the rigid cranium, wrapped in three protective membranes called meninges and bathed in cerebrospinal fluid (CSF).',
        scientificFacts: ['Neural pathways strengthen when you practice a skill—a process called neuroplasticity.', 'Your brain generates enough electrical activity while awake to power a small LED light.', 'The blood–brain barrier shields delicate brain tissue from many toxins in blood.'],
        keyTerms: ['Synapse', 'Neurotransmitter', 'Meninges', 'Neuroplasticity']
      },
      g10_12: {
        summary: 'Primary CNS processing organ organized into cortical lobes, subcortical nuclei, cerebellum, and brainstem.',
        mainFunctions: ['Executes higher-order cognition, language, and executive planning in the prefrontal cortex', 'Modulates motor precision and balance via cerebellar feedback loops', 'Maintains cardiorespiratory rhythm and endocrine homeostasis via brainstem and diencephalon'],
        howItWorks: 'Voltage-gated Na+/K+ channels propagate action potentials along myelinated axons (saltatory conduction), triggering Ca²⁺-mediated vesicle exocytosis of neurotransmitters like glutamate, GABA, and dopamine across synaptic clefts.',
        locationNote: 'Encased within the neurocranium, suspended in CSF within the subarachnoid space beneath the dura, arachnoid, and pia mater.',
        scientificFacts: ['Cerebral blood flow is tightly autoregulated (~750 mL/min, ~15% of cardiac output).', 'Long-term potentiation (LTP) in the hippocampus is a primary cellular mechanism for memory consolidation.', 'Glial cells (astrocytes, oligodendrocytes, microglia) roughly equal neurons in number and maintain synaptic metabolism.'],
        keyTerms: ['Action Potential', 'Saltatory Conduction', 'Cerebral Cortex', 'Long-Term Potentiation']
      }
    }
  },
  {
    id: 'spinal_cord',
    name: 'Spinal Cord & Nerves',
    latinName: 'Medulla spinalis',
    system: 'nervous',
    relatedSystems: ['skeletal', 'muscular'],
    relatedOrganIds: ['brain', 'spine'],
    searchKeywords: ['nerve', 'spine', 'reflex', 'messages', 'signal', 'back'],
    labelAnchor: [-0.04, 1.18, -0.06],
    cameraTarget: [0, 1.18, 0],
    cameraPosition: [0.55, 1.24, -1.3],
    accentColor: '#8B5CF6',
    gradeContent: {
      g1_3: {
        summary: 'A long message highway running down your back that connects your brain to your arms, legs, and tummy.',
        mainFunctions: ['Carries brain messages down to your hands and feet', 'Sends touch feelings back up to your brain', 'Helps you pull your hand away quickly from hot things'],
        howItWorks: 'Think of it like a bundle of tiny wires inside your backbone. Messages zip up and down in a blink!',
        locationNote: 'Protected inside the hollow bones of your spine (backbone).',
        scientificFacts: ['Nerves branch out like tree roots all the way to your fingertips and toes.', 'A knee tap reflex happens so fast it doesn’t even wait for your brain first.'],
        keyTerms: ['Backbone', 'Nerves', 'Reflex']
      },
      g4_6: {
        summary: 'The main nerve bundle carrying electrical signals between the brain and the rest of the body.',
        mainFunctions: ['Links the brain with peripheral nerves in arms and legs', 'Triggers fast protective reflex arcs', 'Relays signals for pain, temperature, pressure, and motion'],
        howItWorks: 'Sensory nerves send information into the spinal cord, while motor nerves carry movement orders out to muscles.',
        locationNote: 'Runs through the central canal of the vertebral column from the brainstem to the lower back.',
        scientificFacts: ['An adult spinal cord is about 45 cm long and roughly as thick as your thumb.', '31 pairs of spinal nerves branch out to serve every zone of the body.'],
        keyTerms: ['Reflex Arc', 'Sensory Nerve', 'Motor Nerve']
      },
      g7_9: {
        summary: 'Cylindrical CNS highway transmitting ascending sensory and descending motor pathways with rapid reflex circuits.',
        mainFunctions: ['Conducts bidirectional nerve impulses between brain and PNS', 'Coordinates monosynaptic and polysynaptic spinal reflexes', 'Integrates autonomic signaling to organs and vessels'],
        howItWorks: 'White matter outer tracts carry myelinated axons rapidly up and down, while butterfly-shaped inner gray matter contains neuron cell bodies and reflex interneurons.',
        locationNote: 'Extends from the foramen magnum down to lumbar vertebra L1–L2 inside the vertebral canal.',
        scientificFacts: ['Dorsal roots carry incoming sensory fibers; ventral roots carry outgoing motor fibers.', 'Below L2, hanging nerve roots form a bundle called the cauda equina ("horse’s tail").'],
        keyTerms: ['Gray Matter', 'White Matter', 'Dorsal Root', 'Cauda Equina']
      },
      g10_12: {
        summary: 'Segmented CNS conduit mediating spinothalamic/corticospinal tracts, spinal reflexes, and autonomic outflow.',
        mainFunctions: ['Routes sensory afferents via dorsal column–medial lemniscus and spinothalamic tracts', 'Delivers voluntary motor commands via lateral corticospinal tracts', 'Houses sympathetic (T1–L2) and parasympathetic (S2–S4) preganglionic neurons'],
        howItWorks: 'Afferent signals enter via dorsal root ganglia; rapid reflexes synapse directly onto alpha motor neurons (or via interneurons) in the ventral horn before descending cortical modulation arrives.',
        locationNote: 'Within the vertebral canal surrounded by epidural fat, meninges, and CSF, ending at the conus medullaris (L1–L2).',
        scientificFacts: ['Lower motor neuron lesions cause flaccid paralysis, whereas upper motor neuron lesions produce spasticity.', 'The spinal cord stops lengthening around age 4 while the bony vertebral column keeps growing.'],
        keyTerms: ['Corticospinal Tract', 'Alpha Motor Neuron', 'Conus Medullaris', 'Dermatome']
      }
    }
  },

  // CIRCULATORY SYSTEM
  {
    id: 'heart',
    name: 'Heart',
    latinName: 'Cor',
    system: 'circulatory',
    relatedSystems: ['respiratory', 'muscular', 'nervous'],
    relatedOrganIds: ['vessels', 'lungs_left', 'lungs_right', 'ribcage'],
    searchKeywords: ['cardiac', 'pump', 'blood', 'pulse', 'beat', 'ventricle', 'atrium', 'chest'],
    labelAnchor: [0.03, 1.31, 0.08],
    cameraTarget: [0.02, 1.31, 0.03],
    cameraPosition: [0.28, 1.36, 0.88],
    accentColor: '#2563EB',
    gradeContent: {
      g1_3: {
        summary: 'A strong muscle pump about the size of your fist that keeps blood moving through your whole body.',
        mainFunctions: ['Pumps blood with fresh oxygen to every part of you', 'Sends used blood to your lungs to get fresh air', 'Beats steadily day and night without stopping'],
        howItWorks: 'Your heart squeezes and relaxes like a strong rubber ball. Every squeeze pushes blood out through tubes called blood vessels.',
        locationNote: 'In the center-left of your chest, tucked safely behind your ribcage.',
        scientificFacts: ['Your heart beats about 100,000 times every single day!', 'When you run, your heart beats faster to bring extra oxygen to your legs.', 'The "lub-dub" sound is made by tiny doors (valves) closing inside.'],
        keyTerms: ['Muscle', 'Heartbeat', 'Blood', 'Valves']
      },
      g4_6: {
        summary: 'A four-chambered muscular pump circulating oxygen-rich and oxygen-poor blood in two loops.',
        mainFunctions: ['Right side pumps oxygen-poor blood to the lungs', 'Left side pumps oxygen-rich blood to the rest of the body', 'One-way valves keep blood flowing forward'],
        howItWorks: 'Upper chambers (atria) collect returning blood, and strong lower chambers (ventricles) pump it out. Blood goes to the lungs to pick up oxygen, then returns to be pumped body-wide.',
        locationNote: 'In the middle of the chest (mediastinum), tilted slightly toward the left side between the lungs.',
        scientificFacts: ['Each day, your heart pumps roughly 7,500 liters of blood.', 'The left side wall is thicker because it pumps blood to your whole body, not just the nearby lungs.', 'Your pulse is the wave of blood felt each time the heart squeezes.'],
        keyTerms: ['Atria', 'Ventricles', 'Arteries', 'Veins']
      },
      g7_9: {
        summary: 'Myogenic four-chambered pump driving pulmonary and systemic circulation via synchronized electrical pacing.',
        mainFunctions: ['Maintains continuous pressure for systemic and pulmonary flow', 'Prevents mixing of oxygenated and deoxygenated blood', 'Adjusts cardiac output during exercise or rest via autonomic signals'],
        howItWorks: 'The SA node pacemaker fires electrical impulses across the atria, delays briefly at the AV node, and sweeps down Purkinje fibers so ventricles contract from the apex upward.',
        locationNote: 'Thoracic cavity within the pericardial sac, resting on the diaphragm behind the sternum.',
        scientificFacts: ['Cardiac output equals Heart Rate × Stroke Volume (~5 liters/minute at rest).', 'Coronary arteries on the heart’s outer surface supply oxygen directly to the heart muscle itself.', 'Four valves (tricuspid, pulmonary, mitral, aortic) enforce unidirectional flow.'],
        keyTerms: ['SA Node', 'Myocardium', 'Stroke Volume', 'Pericardium']
      },
      g10_12: {
        summary: 'Dual-circuit striated muscular organ driven by intrinsic sinoatrial pacemaking and Frank–Starling mechanics.',
        mainFunctions: ['Generates systemic systolic pressure (~120 mmHg) vs. low-resistance pulmonary pressure (~25 mmHg)', 'Coordinates atrial-ventricular electromechanical coupling', 'Regulates perfusion dynamically through baroreceptor and neurohormonal control'],
        howItWorks: 'Spontaneous diastolic depolarization in SA node funny (If) channels initiates cardiac action potentials with plateau phases sustained by L-type Ca²⁺ influx. Valves open/close passively via pressure gradients across the cardiac cycle.',
        locationNote: 'Middle mediastinum within the fibrous and serous pericardium; apex lies at the 5th intercostal space, midclavicular line.',
        scientificFacts: ['Intercalated discs couple cardiomyocytes mechanically (desmosomes) and electrically (gap junctions) as a functional syncytium.', 'Left ventricular myocardium is roughly 3× thicker than the right to overcome systemic vascular resistance.', 'Vagal parasympathetic tone lowers resting HR below the SA node’s intrinsic ~100 bpm rate.'],
        keyTerms: ['Frank–Starling Law', 'Sinoatrial Node', 'Cardiac Output', 'Intercalated Discs']
      }
    }
  },
  {
    id: 'vessels',
    name: 'Major Arteries & Veins',
    latinName: 'Aorta et Venae cavae',
    system: 'circulatory',
    relatedSystems: ['respiratory', 'urinary', 'muscular'],
    relatedOrganIds: ['heart', 'kidneys', 'lungs_left'],
    searchKeywords: ['artery', 'vein', 'aorta', 'blood vessel', 'capillary', 'circulation', 'vena cava'],
    labelAnchor: [-0.07, 1.07, 0.05],
    cameraTarget: [0, 1.15, 0],
    cameraPosition: [0.35, 1.25, 1.55],
    accentColor: '#EF4444',
    gradeContent: {
      g1_3: {
        summary: 'Tiny and large tubes that act like roads carrying blood from your heart to every finger and toe.',
        mainFunctions: ['Arteries carry fresh red blood out from your heart', 'Veins carry used blood back to your heart', 'Delivers food and air to every part of your body'],
        howItWorks: 'Every time your heart beats, blood zips through these tubes like cars driving along a giant two-way highway.',
        locationNote: 'Running all throughout your head, neck, chest, belly, arms, and legs.',
        scientificFacts: ['If you lined up all your blood vessels end to end, they could wrap around Earth more than twice!', 'Blue-looking lines under your wrist skin are veins close to the surface.'],
        keyTerms: ['Arteries', 'Veins', 'Blood Flow']
      },
      g4_6: {
        summary: 'A closed network of elastic tubes transporting blood, oxygen, nutrients, and wastes everywhere.',
        mainFunctions: ['Thick arteries handle high pressure leaving the heart', 'Microscopic capillaries swap oxygen and food with cells', 'Veins with little valves return blood back to the heart'],
        howItWorks: 'Blood leaves via the giant aorta artery, branches into tiny capillaries around cells, and collects back into veins ending at the vena cava.',
        locationNote: 'Branching systematically from the chest cavity down to the legs and up to the brain.',
        scientificFacts: ['Red blood cells pass through the smallest capillaries one single cell at a time.', 'Leg muscles squeeze veins when you walk, helping push blood upward against gravity.'],
        keyTerms: ['Aorta', 'Vena Cava', 'Capillaries']
      },
      g7_9: {
        summary: 'Hierarchical vascular conduits (arteries, arterioles, capillaries, venules, veins) maintaining systemic perfusion.',
        mainFunctions: ['Regulates blood pressure through smooth-muscle vessel dilation and constriction', 'Enables nutrient, gas, and waste exchange across capillary beds', 'Returns venous blood with one-way valves and skeletal muscle pumping'],
        howItWorks: 'The aorta distributes oxygenated blood from the left ventricle to carotid, subclavian, renal, and femoral branches; low-pressure veins return blood to the right atrium via superior and inferior venae cavae.',
        locationNote: 'Midline great vessels lie along the anterior spine, branching bilaterally into every organ and limb.',
        scientificFacts: ['Capillary walls are only one endothelial cell thick for rapid diffusion.', 'A healthy resting blood pressure is around 120/80 mmHg.'],
        keyTerms: ['Vasoconstriction', 'Endothelium', 'Pulmonary Artery', 'Blood Pressure']
      },
      g10_12: {
        summary: 'Elastic, muscular, and exchange vessels governed by Poiseuille’s law, Starling forces, and endothelial signaling.',
        mainFunctions: ['Arteries dampen pulsatile flow via elastic recoil (Windkessel effect)', 'Arterioles act as primary resistance vessels controlling regional perfusion', 'Capillaries balance hydrostatic and oncotic pressures for fluid homeostasis'],
        howItWorks: 'Vessel resistance scales inversely with radius to the fourth power (R ∝ 1/r⁴), so subtle nitric-oxide-mediated vasodilation or sympathetic vasoconstriction dramatically alters organ blood flow.',
        locationNote: 'Major systemic trunks include the aortic arch, thoracic/abdominal aorta, carotid/iliac/femoral arteries, and paired venae cavae.',
        scientificFacts: ['Veins hold ~60–70% of total blood volume, acting as capacitance reservoirs.', 'Endothelial nitric oxide (NO) is a potent local vasodilator released under shear stress.'],
        keyTerms: ['Poiseuille’s Law', 'Windkessel Effect', 'Oncotic Pressure', 'Nitric Oxide']
      }
    }
  },

  // RESPIRATORY SYSTEM
  {
    id: 'trachea',
    name: 'Trachea & Bronchi',
    latinName: 'Trachea et Bronchi',
    system: 'respiratory',
    relatedSystems: ['circulatory', 'digestive'],
    relatedOrganIds: ['lungs_right', 'lungs_left', 'esophagus'],
    searchKeywords: ['windpipe', 'airway', 'throat', 'breathe', 'tubes', 'cartilage'],
    labelAnchor: [0.02, 1.49, 0.06],
    cameraTarget: [0, 1.48, 0.02],
    cameraPosition: [0.22, 1.52, 0.92],
    accentColor: '#06B6D4',
    gradeContent: {
      g1_3: {
        summary: 'Your windpipe is a sturdy air tube that guides every breath from your throat down into your lungs.',
        mainFunctions: ['Carries fresh air into your lungs when you breathe in', 'Lets old air out when you breathe out', 'Catches dust so your lungs stay clean'],
        howItWorks: 'Bumpy rings keep the tube open like a bendy drinking straw, then it splits into two branches—one for each lung!',
        locationNote: 'Right down the front center of your neck into your upper chest.',
        scientificFacts: ['Feel the bumpy rings gently on the front of your neck—that is your windpipe!', 'A tiny flap stops food from accidentally going down your air tube.'],
        keyTerms: ['Windpipe', 'Airway', 'Branches']
      },
      g4_6: {
        summary: 'A cartilage-ringed airway connecting the voice box (larynx) to the left and right lungs.',
        mainFunctions: ['Channels air smoothly between throat and lungs', 'Filters dust and germs with sticky mucus and tiny hairs', 'Splits into bronchi leading deep inside each lung'],
        howItWorks: 'C-shaped cartilage rings hold the trachea open so it never collapses when you swallow or turn your head. Tiny cilia sweep trapped dust upward.',
        locationNote: 'Anterior to the esophagus, extending from neck level C6 to mid-chest where it bifurcates.',
        scientificFacts: ['The tiny sweeping hairs (cilia) beat hundreds of times a minute to keep your airways clear.', 'The right main bronchus is slightly wider and straighter than the left.'],
        keyTerms: ['Cartilage Rings', 'Bronchi', 'Cilia', 'Mucus']
      },
      g7_9: {
        summary: 'Conducting airway lined with ciliated epithelium that warms, humidifies, and filters inhaled air.',
        mainFunctions: ['Provides a patent, flexible conduit into the bronchial tree', 'Traps airborne particulates via the mucociliary escalator', 'Branches into primary, secondary, and tertiary bronchi'],
        howItWorks: 'Hyaline cartilage C-rings prevent collapse during negative inspiratory pressure while the flexible posterior wall allows the esophagus behind it to expand during swallowing.',
        locationNote: 'Extends from the inferior larynx to the carina (T4–T5 level), branching into both lungs.',
        scientificFacts: ['Air is warmed close to body temperature (37°C) and humidified before reaching alveoli.', 'Smooth muscle in smaller bronchioles constricts or dilates to regulate airflow.'],
        keyTerms: ['Carina', 'Mucociliary Escalator', 'Bronchioles', 'Hyaline Cartilage']
      },
      g10_12: {
        summary: 'Proximal conducting zone featuring pseudostratified ciliated columnar epithelium and hyaline cartilage support.',
        mainFunctions: ['Maintains low-resistance airflow with structural patency across pressure swings', 'Executes innate immune clearance via goblet-cell mucus and coordinated ciliary beating', 'Transduces irritant reflexes triggering the cough response at the carina'],
        howItWorks: 'Sixteen to twenty C-shaped hyaline cartilage rings bridged posteriorly by trachealis smooth muscle maintain luminal radius; parasympathetic ACh promotes bronchoconstriction while β₂-adrenergic stimulation drives bronchodilation.',
        locationNote: 'Anterior mediastinum from C6 to the sternal angle (T4–T5), splitting into mainstem bronchi.',
        scientificFacts: ['The conducting zone (~150 mL) forms anatomical dead space that does not participate directly in gas exchange.', 'The carina contains dense irritant receptors making it the most sensitive site for the cough reflex.'],
        keyTerms: ['Anatomical Dead Space', 'Trachealis Muscle', 'β₂-Adrenergic', 'Pseudostratified Epithelium']
      }
    }
  },
  {
    id: 'lungs_left',
    name: 'Left Lung',
    latinName: 'Pulmo sinister',
    system: 'respiratory',
    relatedSystems: ['circulatory', 'muscular', 'skeletal'],
    relatedOrganIds: ['heart', 'trachea', 'lungs_right', 'diaphragm'],
    searchKeywords: ['lung', 'breathe', 'oxygen', 'air', 'carbon dioxide', 'respiration', 'alveoli'],
    labelAnchor: [0.13, 1.34, 0.06],
    cameraTarget: [0.06, 1.34, 0],
    cameraPosition: [0.42, 1.38, 0.96],
    accentColor: '#0891B2',
    gradeContent: {
      g1_3: {
        summary: 'One of two soft, spongy air bags in your chest that fills with fresh air every time you breathe in.',
        mainFunctions: ['Takes fresh oxygen from the air you breathe', 'Gives oxygen to your blood', 'Lets go of carbon dioxide when you breathe out'],
        howItWorks: 'When you take a big breath, your lungs puff up like soft sponges. Your left lung has a cozy little notch to make room for your heart!',
        locationNote: 'Inside the left side of your chest behind your ribs.',
        scientificFacts: ['Your left lung is a tiny bit smaller than your right lung because your heart sits close to it.', 'You breathe in and out about 20,000 times every day.'],
        keyTerms: ['Oxygen', 'Breath', 'Cardiac Notch']
      },
      g4_6: {
        summary: 'Two-lobed spongy organ where inhaled oxygen enters the bloodstream and waste gas exits.',
        mainFunctions: ['Trades oxygen for carbon dioxide in millions of tiny air sacs', 'Helps supply oxygen to every cell via the heart', 'Moves smoothly inside the ribcage when the diaphragm pulls down'],
        howItWorks: 'Air travels down branching tubes into tiny grape-like sacs called alveoli. Oxygen slips across thin walls into blood cells, while carbon dioxide slips out to be breathed away.',
        locationNote: 'Left thoracic cavity, protected by the ribcage and indented by the cardiac notch.',
        scientificFacts: ['Both lungs together contain about 300–500 million alveoli.', 'Healthy lungs are spongy and light enough that they would float on water!'],
        keyTerms: ['Alveoli', 'Gas Exchange', 'Two Lobes', 'Carbon Dioxide']
      },
      g7_9: {
        summary: 'Paired elastic respiratory organ divided into superior and inferior lobes with an indented cardiac notch.',
        mainFunctions: ['Performs pulmonary gas exchange across thin alveolar membranes', 'Supplies oxygenated blood back to the left atrium via pulmonary veins', 'Eliminates metabolic CO₂ to help maintain blood pH'],
        howItWorks: 'Inhalation increases chest volume via diaphragm contraction, lowering pressure so air rushes into alveoli. O₂ diffuses into hemoglobin while CO₂ diffuses out down partial-pressure gradients.',
        locationNote: 'Left pleural cavity, resting superior to the diaphragm and lateral to the heart.',
        scientificFacts: ['Flattened out, the surface area inside both lungs is roughly the size of a tennis court.', 'Left lung has two lobes (superior and inferior), unlike the three-lobed right lung.'],
        keyTerms: ['Hemoglobin', 'Diffusion', 'Pleura', 'Pulmonary Vein']
      },
      g10_12: {
        summary: 'Left bilobed pulmonary organ featuring the cardiac notch and lingula for efficient cardiopulmonary gas exchange.',
        mainFunctions: ['Maximizes gas diffusion across ~70 m² alveolar–capillary surface area', 'Balances ventilation/perfusion (V/Q) matching with pulmonary capillary beds', 'Participates in systemic pH homeostasis via CO₂ elimination and ACE conversion'],
        howItWorks: 'Boyle’s law drives negative-pressure inspiration. Across the 0.5 μm respiratory membrane (Type I pneumocytes + fused basement membrane + capillary endothelium), O₂ and CO₂ obey Fick’s law of diffusion; surfactant from Type II cells lowers surface tension.',
        locationNote: 'Left hemithorax inside visceral/parietal pleura with negative intrapleural pressure (−4 mmHg at rest).',
        scientificFacts: ['The lingula is the left-lung homologue of the right middle lobe.', 'Surfactant reduces alveolar collapse risk (atelectasis) according to the Law of Laplace.'],
        keyTerms: ['Fick’s Law', 'Surfactant', 'Type II Pneumocytes', 'V/Q Matching']
      }
    }
  },
  {
    id: 'lungs_right',
    name: 'Right Lung',
    latinName: 'Pulmo dexter',
    system: 'respiratory',
    relatedSystems: ['circulatory', 'muscular', 'skeletal'],
    relatedOrganIds: ['trachea', 'lungs_left', 'diaphragm', 'liver'],
    searchKeywords: ['lung', 'breathe', 'oxygen', 'three lobes', 'air'],
    labelAnchor: [-0.13, 1.35, 0.06],
    cameraTarget: [-0.06, 1.35, 0],
    cameraPosition: [-0.42, 1.39, 0.96],
    accentColor: '#0E7490',
    gradeContent: {
      g1_3: {
        summary: 'Your slightly bigger lung on the right side of your chest that fills with fresh air with every breath.',
        mainFunctions: ['Pulls fresh oxygen into your body', 'Pushes old air back out when you exhale', 'Works right beside your left lung to keep you energetic'],
        howItWorks: 'Every breath fills tiny air bubbles inside your right lung so your blood can pick up oxygen and zoom it to your muscles.',
        locationNote: 'Inside the right side of your chest, just above your liver.',
        scientificFacts: ['Your right lung has 3 sections (lobes), while your left lung has 2.', 'It sits just a little higher than the left lung because the liver sits beneath it!'],
        keyTerms: ['Oxygen', 'Three Lobes', 'Exhale']
      },
      g4_6: {
        summary: 'The larger three-lobed lung responsible for roughly 55% of your total breathing capacity.',
        mainFunctions: ['Brings oxygen across thin alveoli into red blood cells', 'Releases carbon dioxide waste gas', 'Helps you speak and sing when air flows upward'],
        howItWorks: 'Branching bronchi carry air into the superior, middle, and inferior lobes, where capillaries quickly trade carbon dioxide for oxygen.',
        locationNote: 'Right chest cavity above the diaphragm and liver, sheltered by the ribs.',
        scientificFacts: ['Because the right lung is wider, it usually absorbs slightly more air than the left.', 'The lungs are the only internal organs constantly exposed to outside air.'],
        keyTerms: ['Superior Lobe', 'Middle Lobe', 'Inferior Lobe']
      },
      g7_9: {
        summary: 'Three-lobed spongy respiratory organ positioned above the right hemidiaphragm and liver.',
        mainFunctions: ['Drives over half of total pulmonary gas exchange volume', 'Provides elastic recoil enabling passive exhalation at rest', 'Filters small blood clots and contributes to vascular signaling'],
        howItWorks: 'Divided by oblique and horizontal fissures into three lobes, each supplied by a lobar bronchus and branching pulmonary arteries carrying deoxygenated blood from the right ventricle.',
        locationNote: 'Right pleural cavity extending from just above the clavicle down to the right dome of the diaphragm.',
        scientificFacts: ['Because the right main bronchus is wider and more vertical, inhaled objects enter it more often.', 'Elastic fibers in lung tissue recoil naturally when the diaphragm relaxes.'],
        keyTerms: ['Oblique Fissure', 'Horizontal Fissure', 'Elastic Recoil']
      },
      g10_12: {
        summary: 'Right trilobed organ with 10 bronchopulmonary segments enabling localized perfusion and ventilation.',
        mainFunctions: ['Supplies ~53–55% of total alveolar gas exchange capacity', 'Enables independent segmental aeration via tertiary bronchi', 'Regulates pulmonary blood pressure and angiotensin-converting enzyme activity'],
        howItWorks: 'Each of the 10 bronchopulmonary segments receives an independent segmental bronchus and arterial branch, while venous drainage follows intersegmental septa back to right superior and inferior pulmonary veins.',
        locationNote: 'Right hemithorax separated into superior, middle, and inferior lobes by horizontal and oblique fissures.',
        scientificFacts: ['The liver pushes the right hemidiaphragm slightly superior relative to the left.', 'Pulmonary vascular resistance drops sharply during exercise via capillary recruitment and distension.'],
        keyTerms: ['Bronchopulmonary Segments', 'Capillary Recruitment', 'Intrapleural Pressure']
      }
    }
  },
  {
    id: 'diaphragm',
    name: 'Diaphragm',
    latinName: 'Diaphragma',
    system: 'respiratory',
    relatedSystems: ['muscular', 'digestive', 'circulatory'],
    relatedOrganIds: ['lungs_left', 'lungs_right', 'stomach', 'liver'],
    searchKeywords: ['breathing muscle', 'hiccup', 'inhale', 'exhale', 'dome'],
    labelAnchor: [0.0, 1.19, 0.09],
    cameraTarget: [0, 1.2, 0.02],
    cameraPosition: [0.22, 1.22, 0.96],
    accentColor: '#22D3EE',
    gradeContent: {
      g1_3: {
        summary: 'A curved umbrella-shaped muscle under your lungs that helps pull air into your body.',
        mainFunctions: ['Flattens down to pull fresh air into your lungs', 'Pushes back up to help you breathe out', 'Helps give you the funny jump called hiccups!'],
        howItWorks: 'Place your hand on your belly and breathe in deeply—your diaphragm moves down to make room for your lungs to expand!',
        locationNote: 'Right underneath both lungs, separating your chest from your tummy.',
        scientificFacts: ['Hiccups happen when your diaphragm suddenly does a quick little twitch.', 'Singers train their diaphragm to hold long, steady notes.'],
        keyTerms: ['Breathing Muscle', 'Hiccups', 'Chest']
      },
      g4_6: {
        summary: 'The primary dome-shaped skeletal muscle powering every calm breath you take.',
        mainFunctions: ['Creates space for lungs to expand during inhalation', 'Relaxes upward to push carbon dioxide out', 'Forms a flexible wall between the chest and abdomen'],
        howItWorks: 'When it contracts, the dome flattens downward, expanding chest space and pulling air inside like opening an accordion. Relaxing lets air flow back out.',
        locationNote: 'Spans the base of the ribcage just below the heart and lungs, above the liver and stomach.',
        scientificFacts: ['The diaphragm does about 70–80% of the work when you breathe quietly.', 'It has openings so food tubes and major blood vessels can pass safely through it.'],
        keyTerms: ['Contract', 'Relax', 'Inhalation', 'Exhalation']
      },
      g7_9: {
        summary: 'Dome-shaped musculotendinous partition driving negative-pressure thoracic ventilation.',
        mainFunctions: ['Generates negative intrathoracic pressure for inspiration', 'Separates thoracic and abdominal cavities', 'Assists venous return and core stability during exertion'],
        howItWorks: 'Phrenic nerve signals trigger contraction, flattening the central tendon downward while external intercostal muscles lift the ribs. Thoracic volume increases, dropping pressure below atmospheric pressure.',
        locationNote: 'Attaches to the lower ribs, sternum (xiphoid process), and lumbar vertebrae.',
        scientificFacts: ['Three key hiatuses allow the aorta, inferior vena cava, and esophagus to traverse the diaphragm.', 'Controlled deep diaphragmatic breathing activates the calming parasympathetic nervous system.'],
        keyTerms: ['Phrenic Nerve', 'Central Tendon', 'Boyle’s Law', 'Thoracic Cavity']
      },
      g10_12: {
        summary: 'Primary inspiratory striated muscle innervated by C3–C5 phrenic nerves driving pressure-gradient ventilation.',
        mainFunctions: ['Expands vertical thoracic dimension to decrease intrapleural pressure', 'Transmits esophageal, aortic (T12), and caval (T8) conduits via dedicated apertures', 'Augments abdominothoracic pressure pump for venous return'],
        howItWorks: 'Inspiratory motor output from the dorsal respiratory group excites C3–C5 phrenic fibers, contracting peripheral muscular fibers toward the central tendon. Resulting thoracic expansion reduces alveolar pressure (~ −1 mmHg), driving passive airflow.',
        locationNote: 'Thoracoabdominal junction with right dome higher over the liver and left dome over the gastric fundus.',
        scientificFacts: ['Mnemonic: "C3, 4, 5 keeps the diaphragm alive."', 'During maximal exercise, accessory muscles (sternocleidomastoid, scalenes) supplement diaphragmatic descent.'],
        keyTerms: ['Phrenic Nerve (C3–C5)', 'Central Tendon', 'Boyle’s Law', 'Hiatus']
      }
    }
  },

  // DIGESTIVE SYSTEM
  {
    id: 'esophagus',
    name: 'Esophagus',
    latinName: 'Oesophagus',
    system: 'digestive',
    relatedSystems: ['muscular', 'respiratory'],
    relatedOrganIds: ['stomach', 'trachea'],
    searchKeywords: ['food pipe', 'swallow', 'throat', 'tube', 'peristalsis'],
    labelAnchor: [-0.03, 1.44, -0.02],
    cameraTarget: [0, 1.4, 0],
    cameraPosition: [0.35, 1.42, 0.92],
    accentColor: '#F59E0B',
    gradeContent: {
      g1_3: {
        summary: 'A stretchy food tube that pushes swallowed food gently down from your mouth to your stomach.',
        mainFunctions: ['Moves chewed food safely to your tummy', 'Uses gentle squeezes so food even travels if you lie down'],
        howItWorks: 'Soft wave-like squeezes push your snack down the tube like squeezing toothpaste from a tube.',
        locationNote: 'Behind your windpipe, running straight down your chest to your stomach.',
        scientificFacts: ['Food takes only about 5 to 8 seconds to travel down your esophagus!', 'You can even swallow water while doing a handstand because of those strong muscle waves.'],
        keyTerms: ['Food Pipe', 'Swallow', 'Muscles']
      },
      g4_6: {
        summary: 'A muscular tube connecting your throat to your stomach using rhythmic wave contractions.',
        mainFunctions: ['Transports food and liquids rapidly to the stomach', 'Keeps acid from splashing back up using a muscle ring', 'Produces mucus to help food slide smoothly'],
        howItWorks: 'Smooth muscle layers contract in a coordinated wave called peristalsis to move swallowed food (a bolus) downward through the chest.',
        locationNote: 'Posterior to the trachea, running through the chest and an opening in the diaphragm.',
        scientificFacts: ['About 25 cm long in an adult.', 'The lower esophageal sphincter closes tightly after food enters the stomach.'],
        keyTerms: ['Peristalsis', 'Bolus', 'Sphincter']
      },
      g7_9: {
        summary: 'Fibromuscular conduit transporting boluses from pharynx to stomach via involuntary peristalsis.',
        mainFunctions: ['Coordinates voluntary-to-involuntary swallowing transitions', 'Prevents gastroesophageal reflux via the lower sphincter', 'Directs food through the diaphragmatic esophageal hiatus'],
        howItWorks: 'Upper skeletal muscle transitions to smooth muscle along the lower two-thirds. Circular and longitudinal layers propagate peristaltic waves regardless of gravity.',
        locationNote: 'Posterior mediastinum behind the trachea and heart, terminating at the gastric cardia.',
        scientificFacts: ['Peristalsis is regulated by the enteric nervous system and vagus nerve.', 'Acid reflux occurs if the lower esophageal sphincter relaxes inappropriately.'],
        keyTerms: ['Enteric Nervous System', 'Smooth Muscle', 'Lower Esophageal Sphincter']
      },
      g10_12: {
        summary: 'Stratified-squamous-lined muscular tube exhibiting striated-to-smooth muscle transition and peristaltic control.',
        mainFunctions: ['Propels ingested boluses via primary and secondary peristaltic waves', 'Maintains anti-reflux barrier tone at the gastroesophageal junction', 'Protects against mechanical abrasion via non-keratinized stratified squamous epithelium'],
        howItWorks: 'Vagal swallowing centers trigger sequential contraction behind the bolus and nitric-oxide-mediated receptive relaxation ahead of it, coordinated through Auerbach’s myenteric plexus.',
        locationNote: 'C6 to T11 vertebral levels, traversing the muscular diaphragm at the T10 esophageal hiatus.',
        scientificFacts: ['Lacks a serosal layer (uses adventitia), allowing rapid spread of esophageal inflammation.', 'Upper third = skeletal muscle, middle third = mixed, lower third = smooth muscle.'],
        keyTerms: ['Myenteric Plexus', 'Stratified Squamous', 'Receptive Relaxation', 'T10 Hiatus']
      }
    }
  },
  {
    id: 'liver',
    name: 'Liver',
    latinName: 'Hepar',
    system: 'digestive',
    relatedSystems: ['circulatory', 'urinary'],
    relatedOrganIds: ['gallbladder', 'stomach', 'pancreas'],
    searchKeywords: ['bile', 'filter', 'detox', 'metabolism', 'right side', 'largest internal organ'],
    labelAnchor: [-0.09, 1.13, 0.08],
    cameraTarget: [-0.06, 1.12, 0.02],
    cameraPosition: [-0.36, 1.16, 0.92],
    accentColor: '#B45309',
    gradeContent: {
      g1_3: {
        summary: 'Your body’s biggest helper organ inside your belly—it cleans your blood and stores extra energy.',
        mainFunctions: ['Cleans out things your body does not need', 'Stores energy from food like a battery', 'Makes a helpful juice called bile to break down fats'],
        howItWorks: 'Blood from your tummy visits your liver first so it can filter it, save extra sugar for playtime, and keep you healthy.',
        locationNote: 'On the upper right side of your belly, tucked just beneath your ribs.',
        scientificFacts: ['Your liver does over 500 different jobs!', 'It is the only organ inside you that can actually regrow a missing piece!'],
        keyTerms: ['Filter', 'Energy Storage', 'Bile']
      },
      g4_6: {
        summary: 'The largest internal organ, performing chemical processing, nutrient storage, and blood detoxification.',
        mainFunctions: ['Produces bile to help break apart fats during digestion', 'Filters toxins and breaks down medicines', 'Stores vitamins, iron, and extra sugar (glycogen)'],
        howItWorks: 'Nutrient-rich blood travels straight from the intestines into the liver. Liver cells sort nutrients, build needed proteins, and turn extra glucose into stored energy for later.',
        locationNote: 'Right upper abdomen directly beneath the diaphragm and lower ribs.',
        scientificFacts: ['In an adult, the liver weighs roughly 1.5 kilograms—about the same as a cantaloupe.', 'A small green pouch called the gallbladder stores the bile your liver makes.'],
        keyTerms: ['Glycogen', 'Bile', 'Detoxify', 'Portal Vein']
      },
      g7_9: {
        summary: 'Multifunctional metabolic gland managing nutrient homeostasis, bile production, protein synthesis, and detoxification.',
        mainFunctions: ['Synthesizes bile salts for lipid emulsification', 'Converts excess glucose to glycogen and regulates blood sugar', 'Produces plasma proteins (albumin, clotting factors) and breaks down toxins'],
        howItWorks: 'Blood arrives via both the hepatic artery (oxygenated) and hepatic portal vein (nutrient-rich). Hepatocytes arranged in hexagonal lobules process nutrients and detoxify ammonia into urea.',
        locationNote: 'Right upper quadrant beneath the right hemidiaphragm, split into larger right and smaller left lobes.',
        scientificFacts: ['The liver can regenerate to full functional size from as little as ~25% of healthy tissue.', 'Urea synthesized by the liver travels in blood to the kidneys to be excreted.'],
        keyTerms: ['Hepatocytes', 'Hepatic Portal Vein', 'Urea', 'Emulsification']
      },
      g10_12: {
        summary: 'Primary metabolic and synthetic gland organized into hexagonal hepatic lobules with dual blood supply.',
        mainFunctions: ['Coordinates glycogenesis, glycogenolysis, gluconeogenesis, and lipid metabolism', 'Synthesizes bile acids, albumin, coagulation factors (I, II, V, VII, IX, X), and complement', 'Executes Phase I/II xenobiotic biotransformation and urea-cycle nitrogen detoxification'],
        howItWorks: 'Oxygenated arterial blood and portal venous blood mix within hepatic sinusoids lined by fenestrated endothelium and Kupffer macrophages before draining toward central veins, while bile flows oppositely through canaliculi.',
        locationNote: 'Right hypochondrium and epigastrium beneath the diaphragm; suspended by falciform, coronary, and triangular ligaments.',
        scientificFacts: ['Approximately 75% of hepatic blood flow comes from the portal vein, 25% from the hepatic artery.', 'CYP450 enzyme superfamilies inside hepatocyte smooth ER catalyze oxidative drug metabolism.'],
        keyTerms: ['Hepatic Sinusoids', 'Kupffer Cells', 'Cytochrome P450', 'Urea Cycle']
      }
    }
  },
  {
    id: 'gallbladder',
    name: 'Gallbladder',
    latinName: 'Vesica biliaris',
    system: 'digestive',
    relatedSystems: ['digestive'],
    relatedOrganIds: ['liver', 'small_intestine', 'pancreas'],
    searchKeywords: ['bile', 'green', 'fat', 'storage', 'pouch'],
    labelAnchor: [-0.07, 1.07, 0.09],
    cameraTarget: [-0.06, 1.07, 0.04],
    cameraPosition: [-0.28, 1.09, 0.72],
    accentColor: '#10B981',
    gradeContent: {
      g1_3: {
        summary: 'A tiny green pear-shaped bag under your liver that saves special helper juice for fatty snacks.',
        mainFunctions: ['Stores bile made by your liver', 'Squeezes bile out when you eat pizza, nuts, or cheese'],
        howItWorks: 'When you eat foods with fat or oil, this tiny pouch gives a gentle squeeze to send bile into your tummy tube to help break the fat into tiny drops.',
        locationNote: 'Tucked neatly underneath your liver on the right side.',
        scientificFacts: ['It is only about the size of a small lime or strawberry!', 'Bile is yellowish-green—that is why it is drawn green in science models.'],
        keyTerms: ['Bile', 'Pouch', 'Fats']
      },
      g4_6: {
        summary: 'Small muscular sac that stores and concentrates digestive bile from the liver.',
        mainFunctions: ['Stores bile between meals', 'Concentrates bile by absorbing extra water', 'Releases bile into the small intestine after fatty meals'],
        howItWorks: 'When fatty food enters the small intestine, chemical messengers signal the gallbladder wall to contract and squeeze bile through the bile duct.',
        locationNote: 'Underside of the liver in the right upper abdomen.',
        scientificFacts: ['People can live a healthy normal life even if their gallbladder is removed, because bile drips straight from the liver.', 'It holds about 30–50 milliliters of bile.'],
        keyTerms: ['Concentrate', 'Bile Duct', 'Fat Digestion']
      },
      g7_9: {
        summary: 'Muscular biliary reservoir concentrating hepatic bile and releasing it in response to dietary lipids.',
        mainFunctions: ['Concentrates hepatic bile up to 5–10× via water reabsorption', 'Releases bile via the common bile duct into the duodenum', 'Optimizes fat emulsification for pancreatic lipase'],
        howItWorks: 'Fats and proteins in the duodenum trigger enteroendocrine cells to release CCK (cholecystokinin), which contracts gallbladder smooth muscle and relaxes the sphincter of Oddi.',
        locationNote: 'Inferior visceral surface of the right hepatic lobe.',
        scientificFacts: ['Gallstones form when cholesterol or bilirubin crystallizes inside concentrated bile.', 'Bile does not contain enzymes—it physically breaks large fat globules into tiny droplets.'],
        keyTerms: ['CCK Hormone', 'Duodenum', 'Emulsification', 'Bile Duct']
      },
      g10_12: {
        summary: 'Simple-columnar-lined biliary storage sac regulated by cholecystokinin (CCK) for lipid micelle formation.',
        mainFunctions: ['Concentrates bile acids via Na+/K+-ATPase-driven water absorption', 'Synchronizes postprandial bile ejection with pancreatic secretion', 'Supports micellar solubilization of dietary fatty acids and fat-soluble vitamins (A, D, E, K)'],
        howItWorks: 'I-cells in the duodenal mucosa secrete CCK in response to luminal long-chain fatty acids; CCK binds gallbladder smooth muscle receptors and triggers vagally mediated relaxation of the sphincter of Oddi.',
        locationNote: 'Gallbladder fossa between quadrate and right lobes of the liver; drains via the cystic duct into the common bile duct.',
        scientificFacts: ['Enterohepatic circulation recycles ~95% of bile salts from the terminal ileum back to the liver.', 'The mucosa contains Rokitansky–Aschoff sinuses and lacks a muscularis mucosae layer.'],
        keyTerms: ['Cholecystokinin', 'Micelles', 'Cystic Duct', 'Enterohepatic Circulation']
      }
    }
  },
  {
    id: 'stomach',
    name: 'Stomach',
    latinName: 'Gaster',
    system: 'digestive',
    relatedSystems: ['muscular', 'nervous', 'circulatory'],
    relatedOrganIds: ['esophagus', 'small_intestine', 'liver', 'pancreas'],
    searchKeywords: ['tummy', 'belly', 'acid', 'digest', 'food', 'churn', 'chyme'],
    labelAnchor: [0.06, 1.09, 0.08],
    cameraTarget: [0.05, 1.08, 0.02],
    cameraPosition: [0.35, 1.12, 0.88],
    accentColor: '#EA580C',
    gradeContent: {
      g1_3: {
        summary: 'A stretchy J-shaped blender bag that mixes and mashes up your food after you swallow it.',
        mainFunctions: ['Holds your meal so you don’t have to eat nonstop', 'Mixes food with special juices to turn it into soup', 'Stops sneaky germs that might hitch a ride on food'],
        howItWorks: 'Strong stretchy walls squeeze back and forth like a gentle washing machine, turning food into creamy mush before sending it onward.',
        locationNote: 'Upper left side of your belly, just beneath your ribs.',
        scientificFacts: ['Your stomach stretches to hold a whole lunch and shrinks back when empty.', 'Growling sounds happen when muscles squeeze air and juices around inside!'],
        keyTerms: ['J-Shape', 'Mix', 'Juices']
      },
      g4_6: {
        summary: 'A muscular J-shaped sac using strong acid and churning motions to start protein digestion.',
        mainFunctions: ['Breaks down food mechanically by churning', 'Releases stomach acid and enzymes to break down protein', 'Slowly feeds liquid mixture (chyme) into the small intestine'],
        howItWorks: 'Three muscle layers swirl food together with hydrochloric acid and pepsin enzyme. A thick mucus coat protects the stomach wall from hurting itself.',
        locationNote: 'Left upper quadrant of the abdomen, between the esophagus and small intestine.',
        scientificFacts: ['Stomach lining cells replace themselves completely every few days to stay fresh.', 'An average meal stays in your stomach for about 2 to 4 hours.'],
        keyTerms: ['Hydrochloric Acid', 'Pepsin', 'Chyme', 'Mucus Lining']
      },
      g7_9: {
        summary: 'Acidic muscular reservoir performing mechanical churning and enzymatic proteolysis before duodenal release.',
        mainFunctions: ['Denatures proteins and activates pepsinogen at pH ~1.5–2.5', 'Kills most ingested bacteria', 'Stores and meters acidic chyme via the pyloric sphincter'],
        howItWorks: 'Parietal cells pump HCl while chief cells secrete pepsinogen; oblique, circular, and longitudinal muscles churn the bolus into chyme released in small spurts through the pylorus.',
        locationNote: 'Left upper abdominal quadrant comprising cardia, fundus, body, and pyloric antrum.',
        scientificFacts: ['Rugae folds inside an empty stomach flatten out to accommodate up to ~1–1.5 L of food.', 'Intrinsic factor produced here is essential for absorbing vitamin B₁₂ later in the intestine.'],
        keyTerms: ['Parietal Cells', 'Pepsinogen', 'Pyloric Sphincter', 'Rugae']
      },
      g10_12: {
        summary: 'Exocrine-endocrine J-shaped organ executing acid-catalyzed proteolysis, germicidal defense, and regulated emptying.',
        mainFunctions: ['Maintains extreme acidity (pH 1.5–2.0) via H+/K+-ATPase proton pumps', 'Initiates proteolysis via pepsin and secretes intrinsic factor for B₁₂ uptake', 'Regulates secretion across cephalic, gastric, and intestinal phases via gastrin, histamine, and ACh'],
        howItWorks: 'G-cells release gastrin stimulating parietal HCl and ECL histamine release; bicarbonate-rich mucin forms an unstirred barrier preventing autodigestion. Coordinated antral peristalsis meters chyme (<2 mm particles) through the pylorus.',
        locationNote: 'Intraperitoneal organ from T10–L1 in the epigastric and left hypochondriac regions.',
        scientificFacts: ['A bicarbonate gradient holds mucosal surface pH near 7 despite lumen pH near 1.5.', 'Chief cells produce gastric lipase contributing to early triglyceride hydrolysis.'],
        keyTerms: ['H+/K+-ATPase', 'Gastrin', 'Intrinsic Factor', 'Mucosal Barrier']
      }
    }
  },
  {
    id: 'pancreas',
    name: 'Pancreas',
    latinName: 'Pancreas',
    system: 'digestive',
    relatedSystems: ['circulatory', 'digestive'],
    relatedOrganIds: ['stomach', 'liver', 'small_intestine'],
    searchKeywords: ['insulin', 'blood sugar', 'diabetes', 'enzymes', 'gland'],
    labelAnchor: [0.02, 1.04, 0.01],
    cameraTarget: [0.01, 1.04, -0.02],
    cameraPosition: [0.22, 1.06, 0.78],
    accentColor: '#EAB308',
    gradeContent: {
      g1_3: {
        summary: 'A helpful leaf-shaped helper hiding behind your stomach that balances your body’s sugar fuel.',
        mainFunctions: ['Makes digestive juices to break down snacks', 'Helps keep the right amount of sugar energy in your blood'],
        howItWorks: 'It acts like a sugar helper! When you eat a sweet apple or meal, it tells your cells to soak up energy safely.',
        locationNote: 'Tucked snugly right behind your stomach.',
        scientificFacts: ['It is shaped a bit like a flat feather or a small corn cob.', 'It does two completely different big jobs—helping digestion AND sugar balance!'],
        keyTerms: ['Sugar Balance', 'Helper Juice', 'Behind Stomach']
      },
      g4_6: {
        summary: 'A dual-job gland releasing digestive enzymes into the intestine and insulin into the blood.',
        mainFunctions: ['Makes strong juices that break down carbs, fats, and proteins', 'Neutralizes stomach acid entering the small intestine', 'Makes insulin to help cells take in glucose energy'],
        howItWorks: 'One part squirts bicarbonate and enzymes through a duct into the small intestine; tiny cell islands release insulin and glucagon directly into the bloodstream.',
        locationNote: 'Retroperitoneal zone horizontally across the upper belly behind the stomach.',
        scientificFacts: ['Only about 1–2% of the pancreas handles insulin—yet those tiny cell islands are crucial!', 'Without enough insulin, sugar stays trapped in the blood instead of fueling cells.'],
        keyTerms: ['Insulin', 'Enzymes', 'Blood Sugar', 'Glucagon']
      },
      g7_9: {
        summary: 'Both an exocrine digestive gland and an endocrine regulator controlling blood glucose homeostasis.',
        mainFunctions: ['Secretes amylase, lipase, and proteases into the duodenum', 'Releases bicarbonate to neutralize acidic gastric chyme', 'Maintains glucose homeostasis via insulin (beta cells) and glucagon (alpha cells)'],
        howItWorks: 'Acinar cells discharge enzyme-rich fluid into the main pancreatic duct, while islets of Langerhans monitor blood glucose continuously and release opposing hormones to keep it steady.',
        locationNote: 'Lies transversely across the posterior abdominal wall behind the stomach, head cradled by the duodenum.',
        scientificFacts: ['Trypsinogen is secreted in an inactive form so the pancreas doesn’t digest itself.', 'Alpha and beta cells form a classic negative-feedback homeostatic loop.'],
        keyTerms: ['Islets of Langerhans', 'Amylase', 'Lipase', 'Negative Feedback']
      },
      g10_12: {
        summary: 'Mixed exocrine-endocrine retroperitoneal gland pairing acinar zymogen secretion with islet glycemic control.',
        mainFunctions: ['Produces zymogens (trypsinogen, chymotrypsinogen), α-amylase, pancreatic lipase, and nucleases', 'Buffers duodenal pH (secretin-stimulated HCO₃⁻) for optimal enzyme activity', 'Executes endocrine insulin/glucagon/somatostatin glycemic regulation'],
        howItWorks: 'High blood glucose drives GLUT2 uptake and ATP-sensitive K+ channel closure in β-cells, triggering Ca²⁺-dependent insulin exocytosis. Exocrine ductal cells secrete HCO₃⁻ via CFTR chloride exchangers.',
        locationNote: 'Primarily retroperitoneal at L1–L2 with head in the C-loop of the duodenum and tail reaching the splenic hilum.',
        scientificFacts: ['Enteropeptidase on duodenal brush borders activates trypsinogen to trypsin, initiating the protease cascade.', 'Type 1 diabetes results from autoimmune destruction of pancreatic β-cells.'],
        keyTerms: ['Acinar Cells', 'Enteropeptidase', 'GLUT2 / β-Cells', 'Secretin']
      }
    }
  },
  {
    id: 'small_intestine',
    name: 'Small Intestine',
    latinName: 'Intestinum tenue',
    system: 'digestive',
    relatedSystems: ['circulatory', 'digestive'],
    relatedOrganIds: ['stomach', 'large_intestine', 'liver', 'pancreas'],
    searchKeywords: ['absorb', 'nutrients', 'villi', 'gut', 'coils', 'belly'],
    labelAnchor: [0.01, 0.94, 0.08],
    cameraTarget: [0, 0.95, 0.02],
    cameraPosition: [0.22, 0.98, 0.88],
    accentColor: '#F472B6',
    gradeContent: {
      g1_3: {
        summary: 'A long, curvy folded tube in your belly where your body grabs all the good vitamins and energy from food.',
        mainFunctions: ['Soaks up vitamins and energy from food soup', 'Sends nutrients into your blood so you can grow strong'],
        howItWorks: 'Even though it is called "small," it is actually super long and folded up tight like a garden hose inside your tummy!',
        locationNote: 'Curled right in the center of your belly behind your belly button.',
        scientificFacts: ['If you stretched it out straight, it would be longer than a giraffe is tall (~6 meters)!', 'It is called "small" only because it is skinnier than the large intestine.'],
        keyTerms: ['Nutrients', 'Long Tube', 'Vitamins']
      },
      g4_6: {
        summary: 'A ~6-meter coiled tube where almost all chemical digestion and nutrient absorption take place.',
        mainFunctions: ['Finishes breaking food into tiny usable pieces', 'Absorbs sugars, proteins, fats, and vitamins into blood', 'Uses tiny finger-like bumps (villi) to catch every drop'],
        howItWorks: 'Liver bile and pancreas juices finish digesting food inside the duodenum. Millions of velvety villi lining the wall soak nutrients right into nearby blood capillaries.',
        locationNote: 'Central abdomen, framed neatly by the large intestine.',
        scientificFacts: ['The villi make the inside surface area huge so no nutrition goes to waste.', 'Food takes roughly 4 to 6 hours to travel all the way through.'],
        keyTerms: ['Villi', 'Absorption', 'Duodenum', 'Capillaries']
      },
      g7_9: {
        summary: 'Three-segment absorptive organ (duodenum, jejunum, ileum) maximizing surface area via folds, villi, and microvilli.',
        mainFunctions: ['Completes enzymatic hydrolysis of carbohydrates, lipids, and proteins', 'Absorbs ~90% of nutrients and most digestive water', 'Transports absorbed fats into lymphatic lacteals'],
        howItWorks: 'Circular folds (plicae circulares), finger-like villi, and brush-border microvilli increase surface area dramatically. Sugars and amino acids enter capillaries while lipids enter lacteals.',
        locationNote: 'Abdominal cavity from pyloric sphincter to the ileocecal valve.',
        scientificFacts: ['Roughly 80% of the water in food and digestive juices is absorbed here before the colon.', 'Smooth muscle segmentation mixes chyme continuously with enzymes.'],
        keyTerms: ['Jejunum', 'Ileum', 'Microvilli', 'Lacteals']
      },
      g10_12: {
        summary: 'Primary nutrient absorption conduit lined with enterocytes featuring brush-border enzymes and tight junctions.',
        mainFunctions: ['Completes disaccharide/peptide hydrolysis via membrane-bound brush-border enzymes', 'Executes secondary active cotransport (SGLT1 for glucose/Na+) and chylomicron assembly', 'Houses gut-associated lymphoid tissue (Peyer’s patches) for mucosal immunity'],
        howItWorks: 'Apical Na+-dependent transporters pull monosaccharides and amino acids into enterocytes; absorbed triglycerides re-esterify into chylomicrons entering central lacteals via lymphatic drainage.',
        locationNote: 'Intraperitoneal jejunum/ileum anchored by mesentery; mostly retroperitoneal duodenum.',
        scientificFacts: ['Combined plicae, villi, and microvilli expand absorptive area to ~30–32 m² (re-estimated via modern stereology).', 'Peyer’s patches concentrate in the distal ileum to sample luminal antigens.'],
        keyTerms: ['SGLT1', 'Chylomicrons', 'Peyer’s Patches', 'Enterocytes']
      }
    }
  },
  {
    id: 'large_intestine',
    name: 'Large Intestine',
    latinName: 'Intestinum crassum',
    system: 'digestive',
    relatedSystems: ['digestive', 'urinary'],
    relatedOrganIds: ['small_intestine', 'stomach'],
    searchKeywords: ['colon', 'gut', 'water', 'waste', 'microbiome', 'bacteria'],
    labelAnchor: [-0.11, 0.96, 0.08],
    cameraTarget: [0, 0.95, 0.02],
    cameraPosition: [-0.25, 0.98, 0.98],
    accentColor: '#D97706',
    gradeContent: {
      g1_3: {
        summary: 'A wider tube framing your belly that drinks back extra water from leftover food before waste leaves.',
        mainFunctions: ['Saves water so your body stays hydrated', 'Gets leftover waste ready to leave the body'],
        howItWorks: 'After the small intestine takes the nutrients, this wider frame squeezes back the water and turns leftovers into solid waste.',
        locationNote: 'Wraps around the outside of the small intestine like a picture frame.',
        scientificFacts: ['Billions of friendly tiny helpers (good bacteria) live happily inside it!', 'It is shorter than the small intestine, only about 1.5 meters long.'],
        keyTerms: ['Water Saver', 'Frame', 'Friendly Germs']
      },
      g4_6: {
        summary: 'Wider 1.5-meter digestive frame that reclaims water, salts, and houses beneficial gut bacteria.',
        mainFunctions: ['Absorbs remaining water and electrolytes into blood', 'Supports helpful microbes that make vitamin K', 'Forms and stores solid waste for elimination'],
        howItWorks: 'Leftover material moves up the right side, across the middle, and down the left side as water is soaked back through the colon wall.',
        locationNote: 'Surrounds the small intestine across the ascending, transverse, and descending abdomen.',
        scientificFacts: ['Your gut microbiome helps digest fibers and keeps your immune system sharp.', 'It has characteristic puckered pouches called haustra.'],
        keyTerms: ['Colon', 'Microbiome', 'Vitamin K', 'Electrolytes']
      },
      g7_9: {
        summary: 'Final absorptive and fermentative tract comprising cecum, ascending/transverse/descending/sigmoid colon, and rectum.',
        mainFunctions: ['Reabsorbs residual water and Na+/Cl− ions to maintain hydration', 'Hosts dense symbiotic flora fermenting dietary fiber into short-chain fatty acids', 'Compacts indigestible residue into feces'],
        howItWorks: 'Slow haustral churning maximizes water recovery across simple columnar mucosa rich in goblet cells secreting lubricating mucus.',
        locationNote: 'Frames the peritoneal cavity from the right iliac fossa up, across, and down to the pelvis.',
        scientificFacts: ['Your large intestine contains trillions of microorganisms weighing roughly 1–2 kg.', 'Dietary fiber feeds beneficial bacteria and promotes healthy motility.'],
        keyTerms: ['Cecum', 'Haustra', 'Short-Chain Fatty Acids', 'Goblet Cells']
      },
      g10_12: {
        summary: 'Terminal GI segment performing electrolyte-coupled water recovery, microbial fermentation, and stool consolidation.',
        mainFunctions: ['Recovers ~1.0–1.5 L/day of fluid via ENaC and paracellular pathways', 'Synthesizes butyrate, propionate, and acetate from resistant starch/fiber', 'Produces vitamin K and select B vitamins via commensal bacteria'],
        howItWorks: 'Aldosterone upregulates colonic apical Na+ channels to conserve sodium and water. Colonocytes preferentially oxidize bacterially derived butyrate for metabolic energy, supporting barrier integrity.',
        locationNote: 'Segments: cecum, ascending (retroperitoneal), transverse (intraperitoneal), descending (retroperitoneal), sigmoid colon, rectum.',
        scientificFacts: ['Teniae coli (three longitudinal muscle ribbons) create the segmented haustral pouches.', 'Butyrate serves as an epigenetic HDAC inhibitor linked to mucosal anti-inflammatory effects.'],
        keyTerms: ['Teniae Coli', 'Butyrate', 'Aldosterone / ENaC', 'Haustral Contractions']
      }
    }
  },

  // URINARY SYSTEM
  {
    id: 'kidneys',
    name: 'Kidneys',
    latinName: 'Renes',
    system: 'urinary',
    relatedSystems: ['circulatory', 'skeletal'],
    relatedOrganIds: ['ureters', 'bladder', 'vessels'],
    searchKeywords: ['kidney', 'filter', 'blood', 'urine', 'bean', 'water', 'waste', 'nephron'],
    labelAnchor: [-0.09, 1.02, -0.05],
    cameraTarget: [0, 1.03, -0.03],
    cameraPosition: [0.36, 1.06, -0.96],
    accentColor: '#0D9488',
    gradeContent: {
      g1_3: {
        summary: 'Two bean-shaped cleaners near your lower back that filter dirty bits out of your blood all day long.',
        mainFunctions: ['Cleans your blood like tiny coffee filters', 'Balances the water inside your body', 'Makes pee to carry extra water and waste away'],
        howItWorks: 'Blood passes through your kidneys over and over. They keep the clean good stuff and send the extra waste down to your bladder.',
        locationNote: 'Near your lower back on both sides of your spine, safely tucked behind your tummy.',
        scientificFacts: ['Each kidney is about the size of your own closed fist!', 'You can stay completely healthy even with just one working kidney.'],
        keyTerms: ['Bean Shape', 'Filter', 'Clean Blood']
      },
      g4_6: {
        summary: 'Paired bean-shaped filtering organs that clean blood, balance water, and produce urine.',
        mainFunctions: ['Filters waste products like urea from the bloodstream', 'Controls how much water and salt stay in your body', 'Sends clean blood back to the heart and waste to the bladder'],
        howItWorks: 'Inside each kidney sit about 1 million tiny filters called nephrons. They trap wastes and extra water while sending useful sugar and minerals right back into blood.',
        locationNote: 'Posterior abdominal wall on either side of the spine, protected by lower ribs.',
        scientificFacts: ['Your kidneys filter about 180 liters of fluid every single day—almost all gets saved back!', 'Your right kidney sits slightly lower than the left to make room for your liver.'],
        keyTerms: ['Nephron', 'Urea', 'Filtration', 'Urine']
      },
      g7_9: {
        summary: 'Retroperitoneal bean-shaped organs maintaining fluid, electrolyte, pH, and blood-pressure homeostasis.',
        mainFunctions: ['Excretes nitrogenous wastes (urea, uric acid, creatinine)', 'Balances blood volume, osmolarity, and electrolytes (Na+, K+, Ca²⁺)', 'Secretes erythropoietin (RBC signal) and renin (BP control)'],
        howItWorks: 'Nephrons perform three steps: glomerular filtration forces plasma across tiny capillaries, selective reabsorption recovers glucose and water, and secretion adds remaining wastes into collecting ducts.',
        locationNote: 'Retroperitoneal at T12–L3 levels; right kidney sits slightly lower than the left beneath the liver.',
        scientificFacts: ['Kidneys receive about 20–25% of your entire cardiac output despite their small size.', 'Drinking enough water keeps urine light-colored and prevents crystal buildup.'],
        keyTerms: ['Glomerulus', 'Reabsorption', 'Erythropoietin', 'Retroperitoneal']
      },
      g10_12: {
        summary: 'Paired homeostatic filtration organs containing ~1 million nephrons each regulating GFR, acid-base, and RAAS.',
        mainFunctions: ['Executes glomerular filtration (GFR ~125 mL/min), tubular reabsorption, and secretion', 'Maintains countercurrent multiplication gradient for urine concentration', 'Drives endocrine control via renin (RAAS), erythropoietin, and 1,25-(OH)₂D₃ activation'],
        howItWorks: 'The glomerular filtration barrier (fenestrated endothelium, GBM, podocyte foot processes) passes fluid while excluding albumin. Loop of Henle establishes medullary hyperosmolarity enabling ADH-regulated water recovery in collecting ducts.',
        locationNote: 'Retroperitoneal paravertebral gutters (T12–L3), surrounded by fibrous capsule, perirenal fat, and Gerota’s fascia.',
        scientificFacts: ['Under 1% of the ~180 L daily glomerular filtrate exits as final urine (1–2 L/day).', 'Macula densa cells detect tubular NaCl to autoregulate GFR via tubuloglomerular feedback.'],
        keyTerms: ['Podocytes', 'Countercurrent Multiplier', 'RAAS', 'Tubuloglomerular Feedback']
      }
    }
  },
  {
    id: 'ureters',
    name: 'Ureters',
    latinName: 'Ureteres',
    system: 'urinary',
    relatedSystems: ['muscular'],
    relatedOrganIds: ['kidneys', 'bladder'],
    searchKeywords: ['tubes', 'urine', 'kidney to bladder', 'urinary tract'],
    labelAnchor: [0.05, 0.91, -0.02],
    cameraTarget: [0, 0.92, 0],
    cameraPosition: [0.28, 0.95, 0.92],
    accentColor: '#14B8A6',
    gradeContent: {
      g1_3: {
        summary: 'Two skinny water slides that carry cleaned-out liquid from your kidneys down into your bladder.',
        mainFunctions: ['Connects each kidney to the bladder', 'Pushes urine downward in tiny gentle waves'],
        howItWorks: 'Smooth muscle walls gently squeeze urine downward drop by drop, so it moves smoothly toward the bladder.',
        locationNote: 'Running down the back of your belly from both kidneys into your lower pelvis.',
        scientificFacts: ['They are only about as wide as a cooked spaghetti noodle!', 'One-way entry keeps liquid from ever backing up to the kidneys.'],
        keyTerms: ['Tubes', 'One-Way', 'Kidney to Bladder']
      },
      g4_6: {
        summary: 'Narrow muscular tubes carrying urine steadily from the kidneys into the storage bladder.',
        mainFunctions: ['Transports urine continuously using peristalsis', 'Prevents urine from flowing backward toward the kidneys'],
        howItWorks: 'Small muscular wave squeezes travel down each 25–30 cm ureter every few seconds, entering the bladder at a slanted angle that acts like a natural flap valve.',
        locationNote: 'Descends retroperitoneally on both sides from renal pelvis down to the urinary bladder.',
        scientificFacts: ['Urine travels down continuously—even while you are asleep.', 'Smooth muscle pushes urine downward even if a person is lying flat.'],
        keyTerms: ['Peristalsis', 'Valve Angle', 'Renal Pelvis']
      },
      g7_9: {
        summary: 'Slender fibromuscular ducts using involuntary peristalsis and an oblique flap-valve to convey urine safely.',
        mainFunctions: ['Propels urine from renal pelvis to bladder via smooth muscle waves', 'Prevents vesicoureteral reflux through oblique bladder entry'],
        howItWorks: 'Pacemaker cells in the renal calyces generate peristaltic contractions roughly every 10–15 seconds, lined inside by stretchy transitional epithelium.',
        locationNote: 'Retroperitoneal course crossing over the psoas major muscles and iliac vessels into the posterior bladder.',
        scientificFacts: ['The inner lining stretches smoothly because of umbrella-shaped transitional epithelial cells.', 'Each ureter is typically 25–30 cm long and 3–4 mm wide.'],
        keyTerms: ['Transitional Epithelium', 'Vesicoureteral Reflux', 'Renal Pelvis']
      },
      g10_12: {
        summary: 'Retroperitoneal urothelium-lined conduits conveying urine via intrinsic myogenic peristalsis.',
        mainFunctions: ['Executes coordinated peristaltic bolus transport from calyceal pacemakers', 'Maintains competent ureterovesical junction preventing retrograde ascending infection'],
        howItWorks: 'Stretching of the proximal renal pelvis triggers propagating waves across inner longitudinal and outer circular smooth muscle; increasing intravesical pressure compresses the intramural ureter shut.',
        locationNote: 'Three natural physiological narrowings: ureteropelvic junction, pelvic brim crossing iliac vessels, and ureterovesical junction.',
        scientificFacts: ['Urothelium expresses rigid uroplakin plaques resisting osmotic and chemical urine toxicity.', 'Its three physiological narrowings are common sites where renal calculi can lodge.'],
        keyTerms: ['Urothelium', 'Uroplakin', 'Ureterovesical Junction', 'Physiological Narrowings']
      }
    }
  },
  {
    id: 'bladder',
    name: 'Urinary Bladder',
    latinName: 'Vesica urinaria',
    system: 'urinary',
    relatedSystems: ['nervous', 'muscular'],
    relatedOrganIds: ['kidneys', 'ureters', 'pelvis'],
    searchKeywords: ['pee', 'storage', 'pelvis', 'balloon', 'urine'],
    labelAnchor: [0.0, 0.81, 0.06],
    cameraTarget: [0, 0.82, 0.02],
    cameraPosition: [0.22, 0.86, 0.88],
    accentColor: '#2DD4BF',
    gradeContent: {
      g1_3: {
        summary: 'A soft stretchy balloon in your lower tummy that holds urine until you are ready to use the bathroom.',
        mainFunctions: ['Stores extra water/urine safely', 'Tells your brain when it is getting full!'],
        howItWorks: 'As it fills up, it stretches bigger like a water balloon and gently taps your brain to say "time for a bathroom break!"',
        locationNote: 'Low in your belly right behind your hip bones.',
        scientificFacts: ['When empty it is small like a plum, and when full it grows closer to a small pear or grapefruit.', 'Drinking plenty of water helps flush it out regularly.'],
        keyTerms: ['Stretchy Balloon', 'Storage', 'Pelvis']
      },
      g4_6: {
        summary: 'A flexible, muscular reservoir in the pelvis that expands to store urine comfortably until released.',
        mainFunctions: ['Temporarily holds 300–500 mL of urine', 'Uses stretch sensors to signal the brain when filling', 'Squeezes smoothly during urination'],
        howItWorks: 'Wrinkly inner folds flatten out as urine arrives. Two ring muscles (sphincters)—one automatic and one under your control—keep it sealed until you choose to go.',
        locationNote: 'Anterior pelvic cavity directly behind the pubic bone.',
        scientificFacts: ['Signals to visit the restroom usually begin when the bladder is about half full (~200–250 mL).', 'Its inner waterproof lining keeps urine from leaking into body tissues.'],
        keyTerms: ['Sphincter', 'Stretch Sensors', 'Pelvic Cavity']
      },
      g7_9: {
        summary: 'Hollow distensible organ lined with waterproof urothelium and powered by the detrusor smooth muscle.',
        mainFunctions: ['Stores urine under low pressure via compliant muscular walls', 'Coordinates micturition reflex with brain-controlled voluntary sphincter control'],
        howItWorks: 'As volume rises, stretch receptors signal the spinal cord and pons. Voluntary relaxation of the external sphincter (skeletal muscle) lets the detrusor contract smoothly.',
        locationNote: 'Lower pelvis posterior to the pubic symphysis; expands upward into the abdomen when full.',
        scientificFacts: ['Internal urethral sphincter is involuntary smooth muscle; external sphincter is voluntary skeletal muscle.', 'Average functional capacity in adults is ~400–600 mL.'],
        keyTerms: ['Detrusor Muscle', 'Micturition Reflex', 'Pubic Symphysis']
      },
      g10_12: {
        summary: 'Highly compliant pelvic reservoir combining urothelial barrier plaques, detrusor smooth muscle, and dual-sphincter control.',
        mainFunctions: ['Maintains low intravesical storage pressure (high compliance) via sympathetic tone', 'Executes coordinated voiding via pontine micturition center parasympathetic activation', 'Blocks toxic solute diffusion across tight-junctioned umbrella cells'],
        howItWorks: 'Storage phase: β₃-adrenergic sympathetic signals relax the detrusor while α₁ tone contracts the internal sphincter. Voiding phase: pelvic parasympathetic ACh excites M3 receptors on detrusor while inhibiting Onuf’s nucleus somatic pudendal output.',
        locationNote: 'Extraperitoneal lower pelvis posterior to pubic symphysis; trigonally anchored floor between both ureteric orifices and urethra.',
        scientificFacts: ['The smooth triangular trigone does not distend like the rest of the wall, preventing ureteral distortion.', 'Transitional epithelium transitions from 5–6 layers when empty to 2–3 flattened layers when distended.'],
        keyTerms: ['Detrusor (M3)', 'Trigone', 'Pontine Micturition Center', 'Urothelial Compliance']
      }
    }
  },

  // SKELETAL SYSTEM
  {
    id: 'skull',
    name: 'Skull',
    latinName: 'Cranium',
    system: 'skeletal',
    relatedSystems: ['nervous', 'muscular'],
    relatedOrganIds: ['brain', 'spine'],
    searchKeywords: ['head', 'bone', 'cranium', 'jaw', 'helmet', 'face'],
    labelAnchor: [-0.07, 1.85, 0.08],
    cameraTarget: [0, 1.79, 0],
    cameraPosition: [-0.32, 1.86, 0.96],
    accentColor: '#475569',
    gradeContent: {
      g1_3: {
        summary: 'The hard, super-strong bone helmet around your head that keeps your soft brain safe.',
        mainFunctions: ['Protects your brain like a built-in helmet', 'Shapes your face and holds your jaw for chewing', 'Makes safe pockets for your eyes and ears'],
        howItWorks: 'Even though it feels like one solid bone, your skull is actually made of curved puzzle pieces locked tightly together!',
        locationNote: 'At the very top of your body, surrounding your brain and face.',
        scientificFacts: ['Your jawbone is the only bone in your skull that moves when you talk and eat!', 'Babies have soft spots on their heads so their brains have room to grow.'],
        keyTerms: ['Helmet', 'Brain Safety', 'Jawbone']
      },
      g4_6: {
        summary: 'A curved vault of 22 fused and movable bones protecting the brain, eyes, ears, and airway entry.',
        mainFunctions: ['Shields the delicate brain from bumps', 'Forms sockets for eyes, nose, and inner ears', 'Anchors chewing and facial expression muscles'],
        howItWorks: 'Flat interlocking bones join at wavy lines called sutures. The movable lower jaw (mandible) hinges below your ears so you can chew and speak.',
        locationNote: 'Crowning the cervical vertebrae at the top of the axial skeleton.',
        scientificFacts: ['Eight cranial bones form the braincase and 14 facial bones form your face.', 'Hollow air spaces called sinuses lighten your skull and make your voice echo.'],
        keyTerms: ['Sutures', 'Mandible', 'Sinuses', 'Cranium']
      },
      g7_9: {
        summary: 'Axial skeletal structure composed of 8 cranial and 14 facial bones providing neuroprotection and sensory housing.',
        mainFunctions: ['Encloses the brain, meninges, and cranial nerve exits', 'Supports oral mastication and respiratory openings', 'Provides rigid attachment sites for cervical and facial musculature'],
        howItWorks: 'Synarthrotic fibrous joints (sutures) fuse flat bones rigidly via interlocking edges, while the temporomandibular joint (TMJ) allows hinge and gliding motion for chewing.',
        locationNote: 'Superior axial skeleton articulating with the atlas (C1) vertebra.',
        scientificFacts: ['The mandible is the largest and strongest bone of the human face.', 'Inner cranial bone layers are sandwich-structured (compact–spongy–compact) for impact absorption.'],
        keyTerms: ['TMJ', 'Foramen Magnum', 'Diploe', 'Synarthrosis']
      },
      g10_12: {
        summary: 'Osteological assembly of neurocranium and viscerocranium protecting the encephalon and special sensory apparatuses.',
        mainFunctions: ['Provides rigid cranial vault and basal foramina for cranial nerves I–XII and great vessels', 'Supports biomechanical masticatory loads across structural buttresses', 'Houses paranasal air sinuses reducing cranial mass'],
        howItWorks: 'Flat cranial bones develop via intramembranous ossification rather than endochondral models; the diploë cancellous middle layer dissipates kinetic energy across outer and inner compact tables.',
        locationNote: 'Articulates with C1 (atlas) at occipital condyles supporting nod ("yes") flexion/extension.',
        scientificFacts: ['The pterion is a thin H-shaped suture junction overlying the middle meningeal artery.', 'Suture synostosis patterns progress predictably across adulthood.'],
        keyTerms: ['Neurocranium', 'Intramembranous Ossification', 'Occipital Condyles', 'Pterion']
      }
    }
  },
  {
    id: 'ribcage',
    name: 'Ribcage & Sternum',
    latinName: 'Cavea thoracis',
    system: 'skeletal',
    relatedSystems: ['respiratory', 'circulatory', 'muscular'],
    relatedOrganIds: ['heart', 'lungs_left', 'lungs_right', 'spine'],
    searchKeywords: ['ribs', 'chest bone', 'sternum', 'cage', 'thorax', 'protect'],
    labelAnchor: [-0.15, 1.32, 0.1],
    cameraTarget: [0, 1.32, 0],
    cameraPosition: [0.32, 1.36, 1.05],
    accentColor: '#64748B',
    gradeContent: {
      g1_3: {
        summary: 'A curved cage of strong flexible bones wrapping around your chest to guard your heart and lungs.',
        mainFunctions: ['Keeps your heart and lungs safe from bumps', 'Moves gently out and in every time you breathe'],
        howItWorks: 'Twelve curved bones on each side curve around from your backbone toward your flat chest bone like a protective shield.',
        locationNote: 'Around your entire chest between your shoulders and belly.',
        scientificFacts: ['Most people have 12 pairs of ribs—that is 24 ribs total!', 'Put your hands on your sides and take a deep breath to feel your ribs lift.'],
        keyTerms: ['Shield', '24 Ribs', 'Chest Bone']
      },
      g4_6: {
        summary: 'Bony protective framework made of 12 pairs of ribs, the flat sternum, and upper back vertebrae.',
        mainFunctions: ['Protects heart, lungs, and parts of the liver and spleen', 'Expands and lowers smoothly to assist breathing', 'Connects shoulder bones (clavicles) to the core'],
        howItWorks: 'Springy cartilage connects most ribs to the breastbone (sternum) so the whole cage can flex outward when you breathe in.',
        locationNote: 'Encloses the thoracic cavity.',
        scientificFacts: ['The bottom two pairs of ribs are called "floating ribs" because they don’t attach to the front sternum.', 'The collarbone (clavicle) is the bridge holding your arm away from the ribcage.'],
        keyTerms: ['Sternum', 'Costal Cartilage', 'Floating Ribs', 'Clavicle']
      },
      g7_9: {
        summary: 'Semi-rigid thoracic osteocartilaginous cage enabling negative-pressure ventilation and organ protection.',
        mainFunctions: ['Encases thoracic viscera and upper abdominal organs', 'Executes bucket-handle and pump-handle expansion during inspiration', 'Anchors respiratory intercostal and shoulder-girdle musculature'],
        howItWorks: 'True ribs (1–7) attach directly to the sternum via hyaline cartilage; false ribs (8–10) merge via shared costal margins; floating ribs (11–12) end anteriorly in abdominal muscle.',
        locationNote: 'Formed by thoracic vertebrae T1–T12, 24 ribs, costal cartilages, and manubrium/body/xiphoid sternum.',
        scientificFacts: ['Red bone marrow inside the flat sternum actively produces blood cells throughout adulthood.', 'Elastic costal cartilage keeps the thorax flexible during movement and breathing.'],
        keyTerms: ['True/False Ribs', 'Xiphoid Process', 'Intercostal Muscles', 'Red Marrow']
      },
      g10_12: {
        summary: 'Dynamic thoracic cage uniting T1–T12, twelve paired ribs, costal cartilages, and tripartite sternum.',
        mainFunctions: ['Provides compliant elastic cage resisting inward collapse during sub-atmospheric inspiration', 'Increases anteroposterior ("pump-handle") and transverse ("bucket-handle") diameters', 'Serves as major adult hematopoietic site in sternal cancellous marrow'],
        howItWorks: 'Elevation of ribs by external intercostals rotates costovertebral and costotransverse joints outward, expanding cross-sectional thoracic area and reducing intrathoracic pressure.',
        locationNote: 'Thoracic inlet (T1) superiorly to thoracic outlet framed by costal margins and diaphragm inferiorly.',
        scientificFacts: ['Sternal angle of Louis (T4–T5) marks the 2nd rib articulation, tracheal bifurcation, and aortic arch.', 'Ribs 1–7 (vertebrosternal), 8–10 (vertebrochondral), 11–12 (vertebral/floating).'],
        keyTerms: ['Sternal Angle', 'Costovertebral Joint', 'Bucket-Handle Motion', 'Hematopoiesis']
      }
    }
  },
  {
    id: 'spine',
    name: 'Spine (Vertebral Column)',
    latinName: 'Columna vertebralis',
    system: 'skeletal',
    relatedSystems: ['nervous', 'muscular'],
    relatedOrganIds: ['spinal_cord', 'skull', 'pelvis', 'ribcage'],
    searchKeywords: ['backbone', 'vertebrae', 'back', 'posture', 'discs'],
    labelAnchor: [0.0, 1.24, -0.09],
    cameraTarget: [0, 1.22, -0.04],
    cameraPosition: [0.45, 1.28, -1.25],
    accentColor: '#334155',
    gradeContent: {
      g1_3: {
        summary: 'Your backbone is a stack of strong little ring bones running down your back so you can stand tall and bend.',
        mainFunctions: ['Holds your upper body upright', 'Lets you bend forward, backward, and twist', 'Guards your delicate spinal cord inside'],
        howItWorks: 'Squishy pads sit between each bone ring like little pillows so your back bends smoothly without bumping.',
        locationNote: 'Right down the center of your back from your head to your hips.',
        scientificFacts: ['Your backbone has a gentle S-shape curve that acts like a spring when you jump!', 'You are actually slightly taller in the morning right after waking up.'],
        keyTerms: ['Backbone', 'S-Shape', 'Bend & Twist']
      },
      g4_6: {
        summary: 'A flexible stack of 33 vertebrae cushioned by soft discs supporting the entire upper body.',
        mainFunctions: ['Carries the weight of your head, arms, and torso', 'Surrounds and shields the spinal cord', 'Absorbs shocks when you walk, run, or leap'],
        howItWorks: 'Soft intervertebral discs act as rubbery cushions between bones so the column flexes while keeping nerve tunnels open.',
        locationNote: 'Central axis along the posterior trunk from skull base to pelvis.',
        scientificFacts: ['Adults usually have 26 movable/fused segments: 7 neck, 12 chest, 5 lower back, plus sacrum and tailbone.', 'Gravity compresses the soft discs slightly all day long—sleep lets them plump back up!'],
        keyTerms: ['Vertebrae', 'Discs', 'Shock Absorber', 'Tailbone']
      },
      g7_9: {
        summary: 'Segmented axial column of cervical, thoracic, lumbar, sacral, and coccygeal vertebrae with fibrocartilage discs.',
        mainFunctions: ['Transmits axial loads from cranium to pelvic girdle', 'Protects the spinal cord and spinal nerve roots', 'Permits controlled flexion, extension, lateral bending, and rotation'],
        howItWorks: 'Each disc combines a tough outer annulus fibrosus with a gel-like nucleus pulposus that distributes compression uniformly across adjacent vertebrae.',
        locationNote: 'Midline posterior skeleton connecting skull, ribcage, and sacrum.',
        scientificFacts: ['Natural lordotic and kyphotic curves make the spine ~10× stronger than a straight rod.', 'Intervertebral foramina along the sides let 31 pairs of spinal nerves exit cleanly.'],
        keyTerms: ['Annulus Fibrosus', 'Nucleus Pulposus', 'Lumbar', 'Cervical']
      },
      g10_12: {
        summary: 'Load-bearing articulated axial pillar resisting compressive, shear, and torsional loads via four alternating curves.',
        mainFunctions: ['Distributes biomechanical loads efficiently through cervical/lumbar lordoses and thoracic/sacral kyphoses', 'Encloses the vertebral canal housing spinal cord and cauda equina', 'Provides segmental ligamentous stability and muscular lever arms'],
        howItWorks: 'Viscoelastic fibrocartilage discs deform reversibly under axial compression; anterior/posterior longitudinal ligaments and ligamentum flavum stabilize motion segments while zygapophyseal (facet) joints direct planes of motion.',
        locationNote: 'Axial midline from C1 (atlas) to coccyx; sacral wings articulate with ilia via sacroiliac joints.',
        scientificFacts: ['C1–C2 (atlantoaxial) odontoid pivot provides ~50% of total cervical axial rotation.', 'Disc nutrition relies predominantly on cyclic mechanical diffusion rather than direct blood vessels.'],
        keyTerms: ['Ligamentum Flavum', 'Facet Joints', 'Lordosis / Kyphosis', 'Atlantoaxial Pivot']
      }
    }
  },
  {
    id: 'pelvis',
    name: 'Pelvis',
    latinName: 'Pelvis',
    system: 'skeletal',
    relatedSystems: ['muscular', 'urinary', 'digestive'],
    relatedOrganIds: ['spine', 'legs_bones', 'bladder'],
    searchKeywords: ['hip', 'hips', 'pelvic bone', 'cradle', 'lower body'],
    labelAnchor: [-0.12, 0.84, 0.05],
    cameraTarget: [0, 0.84, 0],
    cameraPosition: [0.32, 0.9, 1.15],
    accentColor: '#64748B',
    gradeContent: {
      g1_3: {
        summary: 'The strong bowl-shaped bone at your hips that holds up your tummy and connects your legs to your back.',
        mainFunctions: ['Supports your upper body when you sit or stand', 'Connects both legs so you can walk and skip', 'Protects soft organs like your bladder'],
        howItWorks: 'Two smooth wing-like hip bones curve around to form a safe cradle where your thigh bones plug right in!',
        locationNote: 'At your hips right between your waist and your legs.',
        scientificFacts: ['The hip socket is shaped like a deep cup so your leg can swing forward, back, and sideways.', 'You can feel the top edges of your hip bones on both sides of your waist!'],
        keyTerms: ['Hip Bowl', 'Socket', 'Balance']
      },
      g4_6: {
        summary: 'A sturdy bony ring transferring your upper-body weight smoothly onto both legs.',
        mainFunctions: ['Links the spine to the femurs via ball-and-socket hip joints', 'Supports and shields lower digestive and urinary organs', 'Provides wide attachment anchors for powerful leg and core muscles'],
        howItWorks: 'Left and right hip bones fuse from three childhood bones (ilium, ischium, pubis) and meet at the back with the triangular sacrum.',
        locationNote: 'Base of the trunk bridging axial and lower appendicular skeletons.',
        scientificFacts: ['The ball-and-socket hip joint is much deeper and steadier than your shoulder joint.', 'When you sit on a hard chair, your weight rests on the curved lower ischial bones.'],
        keyTerms: ['Ilium', 'Sacrum', 'Ball-and-Socket', 'Weight Transfer']
      },
      g7_9: {
        summary: 'Ring-shaped bony girdle formed by paired coxal bones, sacrum, and coccyx anchoring bipedal locomotion.',
        mainFunctions: ['Transfers axial compressive forces to lower extremities', 'Houses and protects bladder, sigmoid colon, and pelvic organs', 'Anchors gluteal, abdominal, and hamstring musculature'],
        howItWorks: 'Load travels from lumbar spine into sacrum, through rigid sacroiliac joints across the iliac arches to the acetabular sockets where femoral heads articulate.',
        locationNote: 'Inferior trunk connecting vertebral column to both lower limbs.',
        scientificFacts: ['The pubic symphysis joins the two front pubic bones with a strong fibrocartilage disc.', 'Wide iliac crests provide massive leverage for standing upright on two legs.'],
        keyTerms: ['Acetabulum', 'Sacroiliac Joint', 'Pubic Symphysis', 'Bipedalism']
      },
      g10_12: {
        summary: 'Biomechanically closed osteoligamentous girdle connecting axial spine to lower-extremity kinetic chains.',
        mainFunctions: ['Resolves bidirectional ground-reaction and gravitational forces across a force-closed arch', 'Protects intrapelvic visceral and neurovascular plexuses', 'Enables stable single-leg stance via abductor lever geometry'],
        howItWorks: 'Three ossification centers (ilium, ischium, pubis) fuse at the triradiate cartilage inside the acetabulum during adolescence. Strong anterior/posterior sacroiliac and sacrotuberous ligaments lock nutation stability.',
        locationNote: 'Spans true (lesser) pelvis below the pelvic brim and false (greater) pelvis between iliac blades.',
        scientificFacts: ['Femoral-head weight transmission is cushioned by labral fibrocartilage sealing synovial fluid.', 'Anterior pelvic tilt alters lumbar lordosis directly through lumbopelvic rhythm.'],
        keyTerms: ['Acetabular Labrum', 'Sacrotuberous Ligament', 'Triradiate Cartilage', 'Lumbopelvic Rhythm']
      }
    }
  },
  {
    id: 'arms_bones',
    name: 'Arm Bones (Humerus, Radius & Ulna)',
    latinName: 'Ossa membri superioris',
    system: 'skeletal',
    relatedSystems: ['muscular'],
    relatedOrganIds: ['biceps', 'ribcage'],
    searchKeywords: ['arm', 'humerus', 'radius', 'ulna', 'elbow', 'wrist', 'shoulder', 'hand'],
    labelAnchor: [-0.29, 1.17, 0.04],
    cameraTarget: [-0.25, 1.18, 0],
    cameraPosition: [-0.65, 1.24, 1.05],
    accentColor: '#94A3B8',
    gradeContent: {
      g1_3: {
        summary: 'The long sturdy bones inside your arms that let you wave, draw, hug, and lift things.',
        mainFunctions: ['Gives your arms shape and strength', 'Works with hinges at your elbow so you can bend your arm'],
        howItWorks: 'One big bone goes from shoulder to elbow, and two slim bones go down to your wrist so you can turn your palm up or down!',
        locationNote: 'Running from each shoulder down through your elbows to your wrists and hands.',
        scientificFacts: ['People joke about hitting their "funny bone"—it’s actually a nerve near your humerus!', 'Your hands alone contain 54 tiny bones combined!'],
        keyTerms: ['Upper Arm', 'Elbow Hinge', 'Wrist Turn']
      },
      g4_6: {
        summary: 'Three long bones per arm enabling wide shoulder motion, elbow bending, and forearm twisting.',
        mainFunctions: ['Humerus forms the upper arm reaching from shoulder to elbow', 'Radius and ulna allow forearm flipping (palm up/down)', 'Anchors arm muscles for lifting, throwing, and writing'],
        howItWorks: 'When you turn a doorknob, the radius smoothly crosses over the ulna! Together with your shoulder’s ball-and-socket, your arm gets amazing reach.',
        locationNote: 'Upper limbs attached to the shoulder girdle (scapula and clavicle).',
        scientificFacts: ['Your thumb-side forearm bone is the radius; your pinky-side bone is the ulna.', 'The shoulder is the most flexible joint in the entire body.'],
        keyTerms: ['Humerus', 'Radius', 'Ulna', 'Scapula']
      },
      g7_9: {
        summary: 'Appendicular lever system uniting humerus, radius, and ulna for precision reach and forearm pronation/supination.',
        mainFunctions: ['Maximizes range of motion at the glenohumeral shoulder joint', 'Provides strong hinge flexion/extension at the elbow', 'Enables rotational pronation/supination for fine tool manipulation'],
        howItWorks: 'Paired elbow hinges combine ulnar trochlear notch strength with radial head pivot motion. Interosseous membrane connects radius and ulna to share force.',
        locationNote: 'Upper extremities extending from glenoid fossa to carpal wrist joints.',
        scientificFacts: ['Each hand contains 27 bones: 8 carpals, 5 metacarpals, and 14 phalanges.', 'Bone shafts (diaphyses) use hollow tubular cortical bone for maximum strength with minimal weight.'],
        keyTerms: ['Pronation / Supination', 'Glenohumeral Joint', 'Interosseous Membrane', 'Phalanges']
      },
      g10_12: {
        summary: 'High-mobility appendicular kinetic chain supporting multi-planar prehension and axial torque transmission.',
        mainFunctions: ['Transfers forces between hand, forearm, brachium, and shoulder girdle', 'Permits 3-DOF glenohumeral articulation and composite elbow flexion/rotation', 'Protects major neurovascular trunks (brachial artery, radial/ulnar/median nerves)'],
        howItWorks: 'During pronation, the radial head pivots within the annular ligament while the distal radius sweeps around the ulnar head. Interosseous membrane fibers transmit axial compression from radius to ulna.',
        locationNote: 'Humerus articulates proximally with glenoid cavity and distally at capitellum/trochlea.',
        scientificFacts: ['The radial nerve spirals tightly inside the radial groove of the midshaft humerus.', 'Long bones remodel continuously along stress lines according to Wolff’s Law.'],
        keyTerms: ['Wolff’s Law', 'Annular Ligament', 'Radial Groove', 'Trochlea / Capitellum']
      }
    }
  },
  {
    id: 'legs_bones',
    name: 'Leg Bones (Femur, Tibia & Fibula)',
    latinName: 'Ossa membri inferioris',
    system: 'skeletal',
    relatedSystems: ['muscular'],
    relatedOrganIds: ['pelvis', 'quadriceps'],
    searchKeywords: ['leg', 'femur', 'thigh', 'tibia', 'shin', 'knee', 'fibula', 'foot'],
    labelAnchor: [0.11, 0.44, 0.06],
    cameraTarget: [0, 0.44, 0],
    cameraPosition: [0.35, 0.56, 1.38],
    accentColor: '#475569',
    gradeContent: {
      g1_3: {
        summary: 'The tallest and strongest bones in your whole body—they hold you up and power running and jumping!',
        mainFunctions: ['Carries your whole body weight safely', 'Lets your knees bend so you can run, hop, and sit'],
        howItWorks: 'Your thigh bone (femur) connects your hip to your knee, and two lower leg bones carry you down to your ankles and feet.',
        locationNote: 'Inside both legs from your hips all the way down to your feet.',
        scientificFacts: ['Your thigh bone (femur) is the longest and strongest bone in your body!', 'Your knees even have a little shield bone called the kneecap.'],
        keyTerms: ['Thigh Bone', 'Kneecap', 'Running']
      },
      g4_6: {
        summary: 'Heavy-duty weight-bearing bones powering standing, walking, sprinting, and jumping.',
        mainFunctions: ['Femur connects hip to knee and supports body weight', 'Tibia (shinbone) carries lower-leg load down to the ankle', 'Fibula stabilizes the ankle and anchors calf muscles'],
        howItWorks: 'Your strong knee joint acts mostly like a door hinge cushioned by smooth cartilage, while the patella kneecap boosts leg-straightening power.',
        locationNote: 'Lower extremities from acetabulum hip sockets to arched foot bones.',
        scientificFacts: ['A healthy femur is stronger per weight than concrete when supporting straight pressure!', 'Each foot has 26 bones arranged into springy shock-absorbing arches.'],
        keyTerms: ['Femur', 'Tibia', 'Fibula', 'Patella']
      },
      g7_9: {
        summary: 'Load-bearing lower appendicular bones adapted for upright posture, impact damping, and powerful propulsion.',
        mainFunctions: ['Supports multiple times body weight during running/jumping', 'Maximizes knee extensor leverage via the sesamoid patella', 'Stores elastic recoil energy inside the arched foot'],
        howItWorks: 'The angled femoral neck directs body weight vertically down the mechanical axis through the medial/lateral tibial plateaus and into the talus dome.',
        locationNote: 'Lower limbs extending from pelvic sockets to plantar arches.',
        scientificFacts: ['Femoral marrow is a rich reservoir of hematopoietic stem cells during childhood.', 'Menisci inside the knee deepen tibial contact surfaces and distribute load.'],
        keyTerms: ['Mechanical Axis', 'Meniscus', 'Sesamoid Bone', 'Plantar Arch']
      },
      g10_12: {
        summary: 'Weight-bearing skeletal columns engineered for high cyclic axial compression and bipedal energy efficiency.',
        mainFunctions: ['Carries ground-reaction loads up to 3–5× body weight during sprinting', 'Optimizes quadriceps moment arm via patellar fulcrum displacement', 'Establishes stable ankle mortise uniting tibia, fibula, and talus'],
        howItWorks: 'Internal trabecular bone along the femoral neck aligns with principal compressive and tensile stress trajectories. The knee locks in terminal extension via the tibial "screw-home" external rotation mechanism.',
        locationNote: 'Femur (hip–knee), tibia and fibula (knee–ankle mortise), articulating with tarsals, metatarsals, and phalanges.',
        scientificFacts: ['Tibial shaft bears ~83% of lower-leg axial load; fibula bears ~17% while anchoring ankle stabilizers.', 'Normal Q-angle maintains patellar tracking during concentric/eccentric quadriceps loading.'],
        keyTerms: ['Trabecular Bone', 'Screw-Home Mechanism', 'Ankle Mortise', 'Q-Angle']
      }
    }
  },

  // MUSCULAR SYSTEM
  {
    id: 'pectorals',
    name: 'Chest & Shoulder Muscles',
    latinName: 'M. pectoralis major & deltoideus',
    system: 'muscular',
    relatedSystems: ['skeletal', 'respiratory', 'circulatory'],
    relatedOrganIds: ['ribcage', 'biceps', 'arms_bones'],
    searchKeywords: ['chest', 'pectoral', 'shoulder', 'deltoid', 'muscle', 'push', 'arms'],
    labelAnchor: [0.11, 1.38, 0.14],
    cameraTarget: [0, 1.38, 0.04],
    cameraPosition: [0.35, 1.44, 1.08],
    accentColor: '#DB2777',
    gradeContent: {
      g1_3: {
        summary: 'Big strong muscles across your chest and shoulders that help you push doors, hug, and lift your arms!',
        mainFunctions: ['Helps you push, clap, and give big hugs', 'Lifts your arms up high to wave or catch a ball'],
        howItWorks: 'These muscles tug gently on your upper arm bones whenever you want to reach forward, sideways, or up!',
        locationNote: 'Across the front of your chest and capping both shoulders.',
        scientificFacts: ['Muscles always pull—they never push—so they work together in friendly pairs!', 'You use these muscles even when you carry a backpack.'],
        keyTerms: ['Push & Hug', 'Shoulder Cap', 'Pulling']
      },
      g4_6: {
        summary: 'Fan-shaped chest muscles and curved shoulder caps that drive arm pushing and lifting.',
        mainFunctions: ['Pectoralis major pulls arms forward and across the chest', 'Deltoids lift your arms out sideways, forward, and backward', 'Helps stabilize your shoulders during sports'],
        howItWorks: 'Tendons tie muscle fibers straight onto your upper arm bone (humerus). When brain signals say "squeeze," fibers shorten and swing your arm.',
        locationNote: 'Anterior upper thorax and superior rounded caps over each shoulder joint.',
        scientificFacts: ['The deltoid is named after the triangle-shaped Greek letter Delta (Δ).', 'Healthy exercise builds tiny extra muscle fibers to make them stronger over time.'],
        keyTerms: ['Pectoralis Major', 'Deltoid', 'Tendon']
      },
      g7_9: {
        summary: 'Multi-angled upper-limb prime movers governing shoulder flexion, abduction, and horizontal adduction.',
        mainFunctions: ['Produces pushing and throwing power across the glenohumeral joint', 'Assists forced inhalation by elevating the upper ribcage', 'Protects the anterior shoulder capsule during dynamic motion'],
        howItWorks: 'Converging pectoral fibers originate from clavicle, sternum, and ribs to insert onto the humerus; anterior, lateral, and posterior deltoid heads selectively aim the arm in 3D space.',
        locationNote: 'Superficial anterior chest wall and lateral shoulder contour.',
        scientificFacts: ['Skeletal muscles are striated under a microscope because of neatly stacked protein filaments.', 'Because deltoid fibers attach close to the shoulder pivot, they trade force for speed and range.'],
        keyTerms: ['Abduction / Adduction', 'Striated Muscle', 'Origin & Insertion']
      },
      g10_12: {
        summary: 'Tri-headed deltoid and clavicular/sternocostal pectoralis major driving multi-planar glenohumeral torque.',
        mainFunctions: ['Executes horizontal adduction, internal rotation, and flexion across the shoulder', 'Stabilizes scapulohumeral rhythm with the deeper rotator cuff', 'Provides accessory respiratory elevation when upper limbs are braced'],
        howItWorks: 'Motor units recruit orderly via Henneman’s size principle; sarcomere actin-myosin cross-bridge cycling powered by ATP hydrolysis shortens muscle fibers along distinct pennation vectors.',
        locationNote: 'Pectoralis major inserts at lateral lip of intertubercular sulcus; deltoid inserts at deltoid tuberosity.',
        scientificFacts: ['Lateral deltoid displays multipennate architecture maximizing cross-sectional force production.', 'Pectoral innervation splits cleanly between lateral and medial pectoral nerves.'],
        keyTerms: ['Cross-Bridge Cycling', 'Multipennate', 'Henneman’s Principle', 'Scapulohumeral Rhythm']
      }
    }
  },
  {
    id: 'biceps',
    name: 'Arm Muscles (Biceps & Forearms)',
    latinName: 'M. biceps brachii',
    system: 'muscular',
    relatedSystems: ['skeletal', 'nervous'],
    relatedOrganIds: ['arms_bones', 'pectorals'],
    searchKeywords: ['bicep', 'tricep', 'arm muscle', 'flex', 'lift', 'forearm'],
    labelAnchor: [0.27, 1.24, 0.06],
    cameraTarget: [0.26, 1.24, 0.02],
    cameraPosition: [0.68, 1.28, 1.02],
    accentColor: '#EC4899',
    gradeContent: {
      g1_3: {
        summary: 'The bouncy muscle bump on the front of your upper arm that pops up when you flex your arm!',
        mainFunctions: ['Bends your elbow to pick up toys and books', 'Helps turn your hand palm-up so you can catch a ball'],
        howItWorks: 'When you bend your elbow, your front muscle squeezes short and fat while the back muscle relaxes long!',
        locationNote: 'Front of your upper arms between your shoulders and elbows.',
        scientificFacts: ['"Biceps" means "two heads" because it attaches at two spots near your shoulder.', 'Try holding your arm up—you can feel your bicep get firm right away!'],
        keyTerms: ['Flex', 'Elbow', 'Pairs']
      },
      g4_6: {
        summary: 'Antagonistic upper-arm muscles bending the elbow and powering grip and wrist control.',
        mainFunctions: ['Biceps flexes the elbow and rotates the forearm palm-up', 'Works opposite the triceps on the back of the arm', 'Forearm muscles move all five fingers like puppet strings'],
        howItWorks: 'When biceps contracts to lift, triceps automatically relaxes to let the elbow bend. To straighten your arm, they switch jobs!',
        locationNote: 'Anterior brachium and antebrachium of both arms.',
        scientificFacts: ['Your fingers actually have almost no muscles inside them—tendons from your forearm pull them!', 'Biceps + triceps form a classic antagonistic muscle pair.'],
        keyTerms: ['Antagonistic Pair', 'Triceps', 'Forearm Tendons']
      },
      g7_9: {
        summary: 'Flexor and supinator muscle pair operating the elbow as a Class-3 lever for rapid hand motion.',
        mainFunctions: ['Flexes elbow and glenohumeral shoulder joints', 'Generates primary forearm supination torque', 'Powers fine finger dexterity via long forearm tendons'],
        howItWorks: 'The bicep pulls on the radial tuberosity just distal to the elbow pivot, creating a third-class lever that maximizes hand speed and lifting distance.',
        locationNote: 'Anterior compartment of upper arm; flexor/extensor groups in forearm.',
        scientificFacts: ['Short and long heads of biceps brachii both cross both the shoulder and elbow joints.', 'ATP energy stored in muscle cells replenishes through cellular respiration.'],
        keyTerms: ['Class-3 Lever', 'Supination', 'Musculocutaneous Nerve']
      },
      g10_12: {
        summary: 'Biarticular anterior brachial flexor/supinator coordinated reciprocally with triceps brachii.',
        mainFunctions: ['Generates peak supination torque at 90° elbow flexion', 'Stabilizes anterior humeral head dynamically via the long head tendon', 'Coordinates antagonist inhibition via spinal Ia inhibitory interneurons'],
        howItWorks: 'Alpha motor neurons innervating biceps synchronously trigger reciprocal inhibition of triceps motor pools so rapid flexion occurs smoothly without opposing co-contraction.',
        locationNote: 'Origin: supraglenoid tubercle & coracoid process; Insertion: radial tuberosity & bicipital aponeurosis.',
        scientificFacts: ['Maximum mechanical efficiency of supination occurs near 90° flexion when radial tuberosity offset peaks.', 'Type I slow-twitch and Type IIa/IIx fast-twitch fiber ratios tailor endurance vs. explosive curl torque.'],
        keyTerms: ['Reciprocal Inhibition', 'Biarticular Muscle', 'Radial Tuberosity', 'Fiber Types']
      }
    }
  },
  {
    id: 'abs',
    name: 'Abdominal Muscles (Core)',
    latinName: 'M. rectus abdominis',
    system: 'muscular',
    relatedSystems: ['skeletal', 'respiratory', 'digestive'],
    relatedOrganIds: ['spine', 'pelvis', 'diaphragm'],
    searchKeywords: ['abs', 'core', 'stomach muscle', 'six pack', 'posture', 'sit up'],
    labelAnchor: [-0.02, 1.06, 0.14],
    cameraTarget: [0, 1.06, 0.04],
    cameraPosition: [0.3, 1.1, 1.02],
    accentColor: '#BE185D',
    gradeContent: {
      g1_3: {
        summary: 'Strong tummy muscles that hold your belly safe and help you sit up straight and bend forward.',
        mainFunctions: ['Helps you sit up from bed and twist to look around', 'Keeps your tummy organs cozy and protected', 'Helps you laugh, cough, and shout!'],
        howItWorks: 'Flat bands of muscle wrap across the front and sides of your middle like a soft stretchy belt.',
        locationNote: 'Along the front center of your tummy between your ribs and hips.',
        scientificFacts: ['Every time you giggle really hard, your tummy muscles get a workout!', 'Strong tummy muscles help keep your back happy.'],
        keyTerms: ['Core', 'Sit Up', 'Balance']
      },
      g4_6: {
        summary: 'Layered abdominal wall muscles stabilizing your spine, posture, and internal organs.',
        mainFunctions: ['Flexes your torso forward and helps you balance', 'Protects digestive organs inside the soft belly cavity', 'Helps push air out strongly when you sneeze or exercise'],
        howItWorks: 'Bands of connective tissue cross the rectus abdominis to create distinct segments, flanked by slanted side muscles (obliques) for twisting.',
        locationNote: 'Anterior abdominal wall spanning from lower ribs/sternum to the pubic bone.',
        scientificFacts: ['You actually have four layers of core muscles working together like a corset.', 'Deep core muscles switch on before your arms or legs even start moving!'],
        keyTerms: ['Rectus Abdominis', 'Obliques', 'Posture']
      },
      g7_9: {
        summary: 'Multi-layered anterior/lateral wall muscles controlling trunk flexion, rotation, and intra-abdominal pressure.',
        mainFunctions: ['Stabilizes the lumbar spine during lifting and athletic motion', 'Assists forced exhalation, coughing, and laughing', 'Creates protective muscular shielding for GI viscera'],
        howItWorks: 'Tendinous intersections segment the rectus abdominis into paired muscle bellies joined centrally along the linea alba, wrapped by external/internal obliques and transverse abdominis.',
        locationNote: 'Anterior abdominal wall between xiphoid/costal cartilages and pubic crest.',
        scientificFacts: ['Increased intra-abdominal pressure stiffens the trunk to protect lumbar discs during heavy lifts.', 'Transverse abdominis fibers run horizontally like a natural weight belt.'],
        keyTerms: ['Linea Alba', 'Intra-Abdominal Pressure', 'Transverse Abdominis']
      },
      g10_12: {
        summary: 'Stratified abdominal wall unit linking thoracic cage and pelvic ring for load stabilization and forced expiration.',
        mainFunctions: ['Executes spinal flexion and resists lumbar hyperextension (anti-extension)', 'Generates coupled trunk rotation via internal/external oblique synergy', 'Increases intra-abdominal pressure via Valsalva coordination'],
        howItWorks: 'Segmented thoracoabdominal nerves (T7–T12) innervate the rectus sheath compartments; aponeuroses from obliques and transversus weave into the midline linea alba to distribute tension evenly.',
        locationNote: 'Enclosed within the rectus sheath between costal cartilages 5–7/xiphoid and pubic symphysis/crest.',
        scientificFacts: ['Below the arcuate line, all three lateral aponeuroses pass anterior to the rectus abdominis.', 'Sub-maximal feed-forward transversus contraction precedes limb movement by ~30–50 ms.'],
        keyTerms: ['Rectus Sheath', 'Arcuate Line', 'Anti-Extension', 'Valsalva']
      }
    }
  },
  {
    id: 'quadriceps',
    name: 'Leg Muscles (Quadriceps & Calves)',
    latinName: 'M. quadriceps femoris & gastrocnemius',
    system: 'muscular',
    relatedSystems: ['skeletal', 'circulatory'],
    relatedOrganIds: ['legs_bones', 'pelvis', 'vessels'],
    searchKeywords: ['quads', 'thigh', 'calf', 'calves', 'leg muscle', 'jump', 'run'],
    labelAnchor: [-0.14, 0.56, 0.1],
    cameraTarget: [0, 0.52, 0.02],
    cameraPosition: [-0.38, 0.62, 1.38],
    accentColor: '#DB2777',
    gradeContent: {
      g1_3: {
        summary: 'The biggest, strongest muscles in your body—they power running, jumping, climbing stairs, and kicking!',
        mainFunctions: ['Straightens your knee when you kick or stand up', 'Pushes you off the ground when you run or jump'],
        howItWorks: 'Four big muscles sit on the front of each thigh, and springy calf muscles sit at the back of your lower legs.',
        locationNote: 'Front of your thighs and back of your lower legs.',
        scientificFacts: ['Your leg muscles do the heaviest lifting all day long whenever you walk!', '"Quadriceps" means "four heads" working side by side.'],
        keyTerms: ['Strongest Muscles', 'Kick', 'Jump']
      },
      g4_6: {
        summary: 'Large lower-limb muscle groups driving knee extension, jumping push-off, and balance.',
        mainFunctions: ['Quadriceps extend the knee for standing, cycling, and sprinting', 'Calf muscles point your toes and act like springs when running', 'Helps squeeze leg veins to send blood back up to your heart'],
        howItWorks: 'The four quad muscles unite into a strong tendon crossing over your kneecap (patella), while calf muscles pull your heel through the tough Achilles tendon.',
        locationNote: 'Anterior thigh and posterior lower leg of both limbs.',
        scientificFacts: ['The Achilles tendon connecting your calf to your heel is the thickest tendon in your entire body!', 'Walking actively boosts circulation back toward your chest.'],
        keyTerms: ['Quadriceps', 'Gastrocnemius', 'Achilles Tendon']
      },
      g7_9: {
        summary: 'High-force thigh extensors and plantar flexors fueling bipedal locomotion and venous return.',
        mainFunctions: ['Extends the knee and absorbs landing impact eccentrically', 'Generates plantarflexion power through the Achilles tendon', 'Operates as the skeletal-muscle venous pump countering gravity'],
        howItWorks: 'Four heads (rectus femoris + three vasti) leverage the patella as a pulley to multiply torque across the knee; gastrocnemius and soleus store elastic energy during stride stance.',
        locationNote: 'Anterior femoral compartment and superficial posterior crural compartment.',
        scientificFacts: ['The soleus muscle is nicknamed the "second heart" because it drives venous return while standing.', 'During landing, quads absorb kinetic energy eccentrically to protect knee ligaments.'],
        keyTerms: ['Eccentric Contraction', 'Plantarflexion', 'Soleus', 'Patellar Tendon']
      },
      g10_12: {
        summary: 'Biomechanical powerhouse uniting quadriceps femoris extensor apparatus and triceps surae plantarflexion unit.',
        mainFunctions: ['Generates peak vertical jump/sprint impulse across knee and ankle joints', 'Dissipates shock via eccentric quadriceps lengthening during gait deceleration', 'Drives high-pressure venous return via deep/superficial calf muscle pump'],
        howItWorks: 'Patella displaces the quadriceps tendon anteriorly, increasing its moment arm across mid-range knee flexion; tibial nerve-innervated gastrocnemius/soleus transfer force through the viscoelastic calcaneal (Achilles) tendon.',
        locationNote: 'Femoral nerve (L2–L4) innervates quadriceps; tibial nerve (S1–S2) innervates gastrocnemius/soleus.',
        scientificFacts: ['Soleus consists predominantly (~80%) of fatigue-resistant Type I oxidative fibers for posture.', 'Stretch-shortening cycle recoil in the Achilles tendon drastically lowers running metabolic cost.'],
        keyTerms: ['Stretch-Shortening Cycle', 'Moment Arm', 'Femoral Nerve', 'Triceps Surae']
      }
    }
  }
];

export const HUMAN_ORGAN_MAP: Record<string, OrganInfo> = HUMAN_ORGANS.reduce(
  (acc, org) => {
    acc[org.id] = org;
    return acc;
  },
  {} as Record<string, OrganInfo>
);

export const SYSTEM_QUIZZES: Record<BodySystemId, AnatomyQuizQuestion[]> = {
  skeletal: [
    {
      id: 'sk-1',
      system: 'skeletal',
      organId: 'skull',
      question: 'Which bony structure acts like a natural helmet to protect your brain?',
      options: ['Ribcage', 'Skull (Cranium)', 'Pelvis', 'Femur'],
      correctIndex: 1,
      hint: 'It sits at the very top of your body around your head.',
      explanationByBand: {
        g1_3: 'Your hard skull keeps your soft brain safe from bumps!',
        g4_6: 'The skull is formed from fused cranial bones that shield your brain.',
        g7_9: 'Interlocking cranial bones connected by sutures enclose and protect the brain.',
        g10_12: 'The neurocranium resists impact via sandwich-structured diploë cancellous bone between compact tables.'
      }
    },
    {
      id: 'sk-2',
      system: 'skeletal',
      organId: 'ribcage',
      question: 'Which two vital organs are shielded directly inside the ribcage?',
      options: ['Kidneys & bladder', 'Heart & lungs', 'Brain & spinal cord', 'Stomach & intestines'],
      correctIndex: 1,
      hint: 'Think about the organs inside your chest.',
      explanationByBand: {
        g1_3: 'Your curved ribs wrap around your chest to keep your heart and lungs safe.',
        g4_6: 'The 12 pairs of ribs and flat sternum form a cage protecting the heart and lungs.',
        g7_9: 'The thoracic cage shields thoracic viscera while expanding for negative-pressure breathing.',
        g10_12: 'True, false, and floating ribs unite with T1–T12 and the sternum to shield cardiopulmonary organs.'
      }
    },
    {
      id: 'sk-3',
      system: 'skeletal',
      organId: 'legs_bones',
      question: 'What is the longest and strongest bone in the human body?',
      options: ['Humerus (upper arm)', 'Sternum (chest bone)', 'Femur (thigh bone)', 'Ulna (forearm)'],
      correctIndex: 2,
      hint: 'You use it every time you take a step, run, or jump.',
      explanationByBand: {
        g1_3: 'Your thigh bone (femur) holds up your body and helps you run fast!',
        g4_6: 'The femur connects your hip to your knee and carries your body weight.',
        g7_9: 'The femur supports high compressive loads across the hip and knee joints.',
        g10_12: 'The femur’s trabecular neck architecture resists forces several times body weight during locomotion.'
      }
    },
    {
      id: 'sk-4',
      system: 'skeletal',
      organId: 'spine',
      question: 'Which structure cushions the bones of your spine so your back bends smoothly?',
      options: ['Intervertebral discs', 'Blood valves', 'Tendons from the arm', 'Alveoli'],
      correctIndex: 0,
      hint: 'Think of soft shock-absorbing pads between vertebrae.',
      explanationByBand: {
        g1_3: 'Soft pillow-like discs sit between your back bones so you can bend and twist!',
        g4_6: 'Intervertebral discs act like cushions and shock absorbers between vertebrae.',
        g7_9: 'Fibrocartilage discs absorb compression while enabling flexible spinal motion.',
        g10_12: 'Each disc pairs a tough annulus fibrosus with a hydrated nucleus pulposus distributing axial loads.'
      }
    },
    {
      id: 'sk-5',
      system: 'skeletal',
      organId: 'pelvis',
      question: 'Which bone ring connects your spine to both legs and protects the bladder?',
      options: ['Clavicle', 'Pelvis', 'Scapula', 'Radius'],
      correctIndex: 1,
      hint: 'You can feel the top edges on the sides of your hips.',
      explanationByBand: {
        g1_3: 'Your hip bowl (pelvis) plugs your legs in and guards your bladder.',
        g4_6: 'The pelvis passes upper-body weight smoothly down into your legs.',
        g7_9: 'Paired hip bones fuse around the sacrum to form deep acetabular sockets for the femurs.',
        g10_12: 'The closed pelvic girdle resolves axial gravitational and ground-reaction forces across sacroiliac joints.'
      }
    }
  ],
  muscular: [
    {
      id: 'mu-1',
      system: 'muscular',
      organId: 'biceps',
      question: 'How do skeletal muscles move a bone at a joint?',
      options: ['They push bones away', 'They pull on bones when they contract', 'They inflate with air', 'They melt and harden'],
      correctIndex: 1,
      hint: 'Think about bending your elbow using your biceps.',
      explanationByBand: {
        g1_3: 'Muscles only pull—never push! They work in pairs to move bones back and forth.',
        g4_6: 'Muscles pull on tendons connected to bones whenever they contract (shorten).',
        g7_9: 'Antagonistic muscle pairs generate opposite pulls across joints to flex and extend limbs.',
        g10_12: 'Actin-myosin cross-bridge cycling generates strictly tensile pulling forces transmitted via tendons.'
      }
    },
    {
      id: 'mu-2',
      system: 'muscular',
      organId: 'quadriceps',
      question: 'Which muscle group sits on the front of your thigh and straightens your knee?',
      options: ['Deltoids', 'Quadriceps', 'Pectorals', 'Biceps'],
      correctIndex: 1,
      hint: 'Its name starts with "quad-" meaning four heads.',
      explanationByBand: {
        g1_3: 'Your big thigh muscles (quads) straighten your legs to kick and jump!',
        g4_6: 'The four quadriceps muscles join over the kneecap to extend your leg.',
        g7_9: 'Quadriceps femoris extends the knee via the patellar pulley mechanism.',
        g10_12: 'Femoral-nerve-innervated quadriceps extend the knee and absorb eccentric landing loads.'
      }
    },
    {
      id: 'mu-3',
      system: 'muscular',
      organId: 'pectorals',
      question: 'Which muscles cap your shoulders and help lift your arms out to the sides?',
      options: ['Deltoids', 'Rectus abdominis', 'Calves', 'Hamstrings'],
      correctIndex: 0,
      hint: 'Named after the triangle-shaped Greek letter Delta.',
      explanationByBand: {
        g1_3: 'Your rounded shoulder muscles help you lift your arms high to wave!',
        g4_6: 'The deltoids cover the shoulders and raise your arms forward, sideways, and back.',
        g7_9: 'Anterior, lateral, and posterior deltoid fibers abduct and aim the glenohumeral joint.',
        g10_12: 'Multipennate lateral deltoid fibers maximize shoulder abduction torque.'
      }
    },
    {
      id: 'mu-4',
      system: 'muscular',
      organId: 'abs',
      question: 'What is a key job of your abdominal (core) muscles?',
      options: ['Pumping blood into veins', 'Stabilizing posture and shielding belly organs', 'Filtering water from blood', 'Making saliva'],
      correctIndex: 1,
      hint: 'They wrap around the front and sides of your tummy.',
      explanationByBand: {
        g1_3: 'Your tummy muscles hold you steady and protect the soft organs inside.',
        g4_6: 'Core muscles keep your posture upright and protect digestive organs.',
        g7_9: 'Abdominal wall muscles flex and rotate the trunk while stabilizing the lumbar spine.',
        g10_12: 'Rectus, obliques, and transversus modulate intra-abdominal pressure and resist spinal extension.'
      }
    },
    {
      id: 'mu-5',
      system: 'muscular',
      organId: 'biceps',
      question: 'Which muscle acts as the partner (antagonist) on the back of your arm opposite the biceps?',
      options: ['Calf', 'Triceps', 'Pectoral', 'Abdominal'],
      correctIndex: 1,
      hint: 'When you straighten your elbow, this muscle pulls.',
      explanationByBand: {
        g1_3: 'Your triceps on the back of your arm stretches your arm back out straight!',
        g4_6: 'Biceps bends the elbow while its partner triceps straightens it.',
        g7_9: 'Biceps and triceps form an antagonistic pair for flexion and extension.',
        g10_12: 'Spinal reciprocal inhibition coordinates biceps flexion with triceps relaxation.'
      }
    }
  ],
  nervous: [
    {
      id: 'ne-1',
      system: 'nervous',
      organId: 'brain',
      question: 'Which part of the nervous system acts as the main control center for thinking and memory?',
      options: ['Kidneys', 'Brain', 'Stomach', 'Lungs'],
      correctIndex: 1,
      hint: 'It rests safely inside your skull.',
      explanationByBand: {
        g1_3: 'Your brain is the boss that helps you think, learn, and remember!',
        g4_6: 'The brain processes senses, memories, thoughts, and movement orders.',
        g7_9: 'The cerebrum and deeper brain regions integrate sensory input and executive control.',
        g10_12: 'Cortical networks and hippocampal circuits govern cognition, perception, and memory consolidation.'
      }
    },
    {
      id: 'ne-2',
      system: 'nervous',
      organId: 'spinal_cord',
      question: 'What carries fast electrical messages between your brain and the rest of your body?',
      options: ['Spinal cord & nerves', 'Esophagus', 'Ureters', 'Ribs'],
      correctIndex: 0,
      hint: 'Protected right inside your backbone.',
      explanationByBand: {
        g1_3: 'Your spinal cord is the message highway down your back!',
        g4_6: 'The spinal cord links the brain to peripheral nerves throughout the body.',
        g7_9: 'Ascending sensory and descending motor tracts travel inside the vertebral canal.',
        g10_12: 'Myelinated axons within spinothalamic and corticospinal tracts mediate rapid CNS–PNS communication.'
      }
    },
    {
      id: 'ne-3',
      system: 'nervous',
      organId: 'brain',
      question: 'What are specialized nerve cells that carry electrical signals called?',
      options: ['Nephrons', 'Neurons', 'Alveoli', 'Villi'],
      correctIndex: 1,
      hint: 'Be careful—this sounds like nephrons (in kidneys), but starts with "Neu-".',
      explanationByBand: {
        g1_3: 'Neurons are tiny message cells inside your brain and nerves!',
        g4_6: 'Billions of neurons pass fast electrical signals across your nervous system.',
        g7_9: 'Neurons communicate via action potentials and chemical neurotransmitters across synapses.',
        g10_12: 'Excitatory and inhibitory synaptic integration drives voltage-gated action potential firing.'
      }
    },
    {
      id: 'ne-4',
      system: 'nervous',
      organId: 'spinal_cord',
      question: 'Why can your hand pull back from something hot before you even finish thinking about it?',
      options: ['Because muscles decide alone', 'Because a spinal reflex arc responds right away', 'Because lungs push it away', 'Because blood cools down'],
      correctIndex: 1,
      hint: 'It takes a quick shortcut through the backbone!',
      explanationByBand: {
        g1_3: 'Your backbone takes a super-fast shortcut to keep your hand safe right away!',
        g4_6: 'A reflex signal skips waiting for the brain and fires straight from the spinal cord.',
        g7_9: 'Spinal reflex arcs route sensory input directly to motor neurons for rapid protection.',
        g10_12: 'Polysynaptic withdrawal reflexes synapse inside spinal gray matter prior to conscious cortical perception.'
      }
    },
    {
      id: 'ne-5',
      system: 'nervous',
      organId: 'brain',
      question: 'Which brain region is especially important for balance and smooth movement?',
      options: ['Gallbladder', 'Cerebellum', 'Bladder', 'Pancreas'],
      correctIndex: 1,
      hint: 'Tucked neatly at the back bottom of the brain.',
      explanationByBand: {
        g1_3: 'The cerebellum at the back of your head keeps you balanced when riding a bike!',
        g4_6: 'The cerebellum coordinates balance, posture, and smooth muscle control.',
        g7_9: 'It fine-tunes motor timing using continuous feedback from muscles and the inner ear.',
        g10_12: 'Purkinje cell circuits within the cerebellum continuously correct motor error signals.'
      }
    }
  ],
  digestive: [
    {
      id: 'di-1',
      system: 'digestive',
      organId: 'stomach',
      question: 'Which organ uses acid and churning muscles to turn swallowed food into a creamy mix?',
      options: ['Stomach', 'Lungs', 'Heart', 'Kidneys'],
      correctIndex: 0,
      hint: 'Located in the upper left side of your belly.',
      explanationByBand: {
        g1_3: 'Your J-shaped stomach mixes your snack into soupy mush!',
        g4_6: 'Hydrochloric acid and pepsin inside the stomach begin digesting proteins.',
        g7_9: 'The stomach converts boluses into acidic chyme prior to duodenal release.',
        g10_12: 'Parietal HCl secretion lowers pH to activate pepsinogen and protect against ingested microbes.'
      }
    },
    {
      id: 'di-2',
      system: 'digestive',
      organId: 'small_intestine',
      question: 'Where are MOST nutrients from food absorbed into the bloodstream?',
      options: ['Trachea', 'Small intestine', 'Esophagus', 'Bladder'],
      correctIndex: 1,
      hint: 'It is a long coiled tube lined with tiny finger-like villi.',
      explanationByBand: {
        g1_3: 'Your long curvy small intestine grabs vitamins and energy from your food!',
        g4_6: 'Millions of tiny villi inside the small intestine absorb nutrients into your blood.',
        g7_9: 'Villi and microvilli give the jejunum and ileum huge surface area for absorption.',
        g10_12: 'Enterocytes absorb monosaccharides, amino acids, and re-esterified lipids across brush borders.'
      }
    },
    {
      id: 'di-3',
      system: 'digestive',
      organId: 'liver',
      question: 'Which organ produces bile to help break down fats?',
      options: ['Liver', 'Lungs', 'Spinal cord', 'Heart'],
      correctIndex: 0,
      hint: 'It sits on the upper right side of your belly under the ribs.',
      explanationByBand: {
        g1_3: 'Your liver makes bile juice to help break apart oily and fatty foods!',
        g4_6: 'The liver produces bile, and the gallbladder stores it until you eat fats.',
        g7_9: 'Hepatocytes synthesize bile salts that emulsify lipids for enzyme digestion.',
        g10_12: 'Hepatic bile acids are recycled via enterohepatic circulation to aid micellar fat uptake.'
      }
    },
    {
      id: 'di-4',
      system: 'digestive',
      organId: 'large_intestine',
      question: 'What is the main job of the large intestine (colon)?',
      options: ['Pumping fresh oxygen', 'Reabsorbing water and forming solid waste', 'Controlling balance', 'Pumping blood'],
      correctIndex: 1,
      hint: 'It wraps around the outside of the small intestine.',
      explanationByBand: {
        g1_3: 'The large intestine drinks back extra water so your body stays hydrated!',
        g4_6: 'It absorbs remaining water and houses helpful gut bacteria.',
        g7_9: 'The colon reclaims water/electrolytes and supports fiber fermentation.',
        g10_12: 'ENaC-mediated fluid recovery and short-chain fatty acid production preserve mucosal homeostasis.'
      }
    },
    {
      id: 'di-5',
      system: 'digestive',
      organId: 'pancreas',
      question: 'Which hormone released by the pancreas helps lower high blood sugar after meals?',
      options: ['Insulin', 'Bile', 'Mucus', 'Urea'],
      correctIndex: 0,
      hint: 'Released from tiny cell islands behind the stomach.',
      explanationByBand: {
        g1_3: 'Insulin tells your cells to soak up energy from the sweet food you ate!',
        g4_6: 'The pancreas releases insulin so glucose can enter your body cells safely.',
        g7_9: 'Beta cells in the islets of Langerhans secrete insulin in response to rising glucose.',
        g10_12: 'GLUT2 sensing and K⁺-ATP channel closure drive Ca²⁺-mediated insulin exocytosis.'
      }
    }
  ],
  respiratory: [
    {
      id: 're-1',
      system: 'respiratory',
      organId: 'lungs_left',
      question: 'Which tiny grape-like air sacs inside the lungs swap oxygen and carbon dioxide?',
      options: ['Nephrons', 'Alveoli', 'Villi', 'Vertebrae'],
      correctIndex: 1,
      hint: 'There are hundreds of millions of them inside both lungs.',
      explanationByBand: {
        g1_3: 'Tiny air bubbles (alveoli) help oxygen jump into your blood!',
        g4_6: 'Oxygen passes through thin alveoli walls while carbon dioxide leaves.',
        g7_9: 'Alveoli provide massive thin-walled surface area for pulmonary diffusion.',
        g10_12: 'Type I pneumocytes and capillary endothelium form the 0.5 μm blood–air barrier.'
      }
    },
    {
      id: 're-2',
      system: 'respiratory',
      organId: 'diaphragm',
      question: 'Which dome-shaped muscle pulls down underneath the lungs when you inhale?',
      options: ['Diaphragm', 'Biceps', 'Stomach', 'Bladder'],
      correctIndex: 0,
      hint: 'It can also twitch to cause hiccups!',
      explanationByBand: {
        g1_3: 'Your curved diaphragm pulls down to let your lungs fill up with fresh air!',
        g4_6: 'Contracting the diaphragm gives your lungs more space to draw air in.',
        g7_9: 'Flattening the diaphragm expands thoracic volume and drops pressure below atmospheric.',
        g10_12: 'Phrenic (C3–C5) excitation flattens the central tendon, establishing negative-pressure inspiration.'
      }
    },
    {
      id: 're-3',
      system: 'respiratory',
      organId: 'trachea',
      question: 'Why does the trachea (windpipe) have sturdy rings of cartilage?',
      options: ['To make blood cells', 'To keep the airway open and prevent collapse', 'To digest food', 'To store water'],
      correctIndex: 1,
      hint: 'Think of a flexible straw that never pinches shut.',
      explanationByBand: {
        g1_3: 'The bumpy rings keep your breathing tube open all the time!',
        g4_6: 'C-shaped cartilage rings hold the windpipe wide open so air flows smoothly.',
        g7_9: 'Hyaline cartilage prevents tracheal collapse during negative inspiratory pressure.',
        g10_12: 'Open posterior ends of C-rings allow esophageal expansion while maintaining luminal patency.'
      }
    },
    {
      id: 're-4',
      system: 'respiratory',
      organId: 'lungs_left',
      question: 'Why is the left lung slightly smaller than the right lung?',
      options: ['It holds food instead', 'To leave room for the heart', 'It does not breathe', 'It has extra ribs'],
      correctIndex: 1,
      hint: 'Look at the notch on the left lung in the 3D model!',
      explanationByBand: {
        g1_3: 'Your left lung has a cozy little space for your heart to sit!',
        g4_6: 'The left lung has two lobes and a cardiac notch to fit next to the heart.',
        g7_9: 'Heart tilt creates the cardiac notch, giving the left lung two lobes instead of three.',
        g10_12: 'The cardiac notch and lingula accommodate the left-anterior apex of the heart.'
      }
    },
    {
      id: 're-5',
      system: 'respiratory',
      organId: 'lungs_right',
      question: 'Which waste gas do your lungs release every time you exhale?',
      options: ['Oxygen', 'Carbon dioxide', 'Nitrogen only', 'Steam only'],
      correctIndex: 1,
      hint: 'Plants love using this gas for photosynthesis!',
      explanationByBand: {
        g1_3: 'When you breathe out, you let go of carbon dioxide that your body finished using.',
        g4_6: 'Your body trades fresh oxygen in for waste carbon dioxide out.',
        g7_9: 'CO₂ diffuses from capillary blood into alveoli down its partial-pressure gradient.',
        g10_12: 'Ventilatory CO₂ elimination regulates carbonic-acid/bicarbonate systemic pH balance.'
      }
    }
  ],
  circulatory: [
    {
      id: 'ci-1',
      system: 'circulatory',
      organId: 'heart',
      question: 'How many chambers are inside the human heart?',
      options: ['2', '3', '4', '6'],
      correctIndex: 2,
      hint: 'Two upper collecting rooms and two lower pumping rooms.',
      explanationByBand: {
        g1_3: 'Your heart has 4 rooms—2 on top and 2 strong ones on the bottom!',
        g4_6: 'Left and right atria sit above the left and right ventricles.',
        g7_9: 'Four chambers keep oxygen-rich systemic blood separate from pulmonary flow.',
        g10_12: 'Complete septation creates dual low- and high-pressure circuits across four cardiac chambers.'
      }
    },
    {
      id: 'ci-2',
      system: 'circulatory',
      organId: 'vessels',
      question: 'Which blood vessels carry blood AWAY from the heart?',
      options: ['Arteries', 'Veins', 'Ureters', 'Bronchi'],
      correctIndex: 0,
      hint: '"A" for Away!',
      explanationByBand: {
        g1_3: 'Arteries carry blood Away from your heart—both start with the letter A!',
        g4_6: 'Thick-walled arteries carry high-pressure blood leaving the heart.',
        g7_9: 'Elastic and muscular arteries distribute blood from ventricles toward capillary beds.',
        g10_12: 'Large elastic arteries convert pulsatile ventricular ejection into continuous Windkessel flow.'
      }
    },
    {
      id: 'ci-3',
      system: 'circulatory',
      organId: 'heart',
      question: 'Which chamber of the heart has the thickest muscular wall?',
      options: ['Right atrium', 'Left atrium', 'Right ventricle', 'Left ventricle'],
      correctIndex: 3,
      hint: 'It has to pump blood all the way through the entire body!',
      explanationByBand: {
        g1_3: 'The bottom-left room has to push blood all the way down to your toes!',
        g4_6: 'The left ventricle pumps oxygen-rich blood to your whole body, not just nearby lungs.',
        g7_9: 'Higher systemic vascular resistance requires a thicker left ventricular myocardium.',
        g10_12: 'LV wall thickness (~3× RV) satisfies Laplace wall-stress balance at ~120 mmHg systolic pressure.'
      }
    },
    {
      id: 'ci-4',
      system: 'circulatory',
      organId: 'vessels',
      question: 'What is the largest artery carrying fresh blood out of the heart?',
      options: ['Aorta', 'Vena cava', 'Trachea', 'Pancreatic duct'],
      correctIndex: 0,
      hint: 'It arches over the top of the heart like a candy cane.',
      explanationByBand: {
        g1_3: 'The big curving aorta sends fresh red blood to your whole body!',
        g4_6: 'Blood leaves the left ventricle directly into the wide, arched aorta.',
        g7_9: 'The aortic arch branches to feed the head, arms, torso, and lower body.',
        g10_12: 'Elastic lamellae in the ascending aorta and arch recoil during diastole to sustain perfusion.'
      }
    },
    {
      id: 'ci-5',
      system: 'circulatory',
      organId: 'vessels',
      question: 'What tiny microscopic vessels let oxygen and nutrients pass straight into body cells?',
      options: ['Arteries', 'Capillaries', 'Tendons', 'Cartilage'],
      correctIndex: 1,
      hint: 'Their walls are only one single cell thick.',
      explanationByBand: {
        g1_3: 'Super tiny tubes called capillaries drop off food and air to every cell!',
        g4_6: 'Thin capillary walls allow easy swapping of oxygen, nutrients, and wastes.',
        g7_9: 'Single-cell-thick endothelium maximizes diffusion between blood and tissues.',
        g10_12: 'Starling forces balance hydrostatic filtration and oncotic reabsorption across capillary beds.'
      }
    }
  ],
  urinary: [
    {
      id: 'ur-1',
      system: 'urinary',
      organId: 'kidneys',
      question: 'What is the main job of your two bean-shaped kidneys?',
      options: ['Filter waste from blood and balance water', 'Pump air into lungs', 'Chew food', 'Store memories'],
      correctIndex: 0,
      hint: 'Think of them as your body’s natural blood filters.',
      explanationByBand: {
        g1_3: 'Your kidneys clean your blood and send extra water out as pee!',
        g4_6: 'About a million nephrons in each kidney filter waste to create urine.',
        g7_9: 'Kidneys remove urea and regulate fluid volume, salts, and blood pressure.',
        g10_12: 'Glomerular filtration and tubular transport maintain osmolarity, electrolytes, and acid-base balance.'
      }
    },
    {
      id: 'ur-2',
      system: 'urinary',
      organId: 'ureters',
      question: 'Which narrow tubes carry urine directly from the kidneys down to the bladder?',
      options: ['Trachea', 'Ureters', 'Esophagus', 'Bronchi'],
      correctIndex: 1,
      hint: 'One connects from each kidney.',
      explanationByBand: {
        g1_3: 'Your ureters act like little water slides carrying pee down to the bladder!',
        g4_6: 'Smooth muscle waves inside the ureters push urine steadily downward.',
        g7_9: 'Oblique entry into the bladder prevents urine from flowing backward to the kidneys.',
        g10_12: 'Urothelium-lined ureters propel boluses via intrinsic myogenic peristalsis.'
      }
    },
    {
      id: 'ur-3',
      system: 'urinary',
      organId: 'bladder',
      question: 'Which stretchy organ stores urine until you are ready to go to the bathroom?',
      options: ['Gallbladder', 'Urinary bladder', 'Stomach', 'Pancreas'],
      correctIndex: 1,
      hint: 'Careful—the gallbladder stores bile, not urine!',
      explanationByBand: {
        g1_3: 'Your urinary bladder stretches like a little balloon to hold urine safely.',
        g4_6: 'Stretch sensors tell your brain when the urinary bladder is filling up.',
        g7_9: 'The detrusor smooth muscle and dual sphincters manage low-pressure storage and release.',
        g10_12: 'Sympathetic β₃ relaxation supports compliant storage; parasympathetic M3 signaling drives voiding.'
      }
    },
    {
      id: 'ur-4',
      system: 'urinary',
      organId: 'kidneys',
      question: 'What are the microscopic filtering units inside each kidney called?',
      options: ['Neurons', 'Nephrons', 'Alveoli', 'Villi'],
      correctIndex: 1,
      hint: 'There are roughly 1 million of them inside each kidney!',
      explanationByBand: {
        g1_3: 'Nephrons are the tiny filters inside your kidneys that keep blood clean!',
        g4_6: 'Each nephron cleans blood and keeps useful sugar and water inside your body.',
        g7_9: 'Nephrons perform filtration, reabsorption, and secretion to form urine.',
        g10_12: 'Glomerulus, proximal/distal tubules, and loop of Henle establish countercurrent concentration.'
      }
    },
    {
      id: 'ur-5',
      system: 'urinary',
      organId: 'kidneys',
      question: 'Why does the right kidney sit slightly lower than the left kidney?',
      options: ['To make room for the liver above it', 'To leave room for the heart', 'Because it is much smaller', 'To protect the lungs'],
      correctIndex: 0,
      hint: 'Think of the largest internal organ in the upper right belly.',
      explanationByBand: {
        g1_3: 'Your big liver sits right on top of the right side, so the right kidney sits a bit lower!',
        g4_6: 'The liver occupies the upper right abdomen right above the right kidney.',
        g7_9: 'Retroperitoneal asymmetry accommodates the large right hepatic lobe.',
        g10_12: 'Right kidney sits approximately 1–2 cm inferior to the left due to hepatic volume.'
      }
    }
  ]
};

export function searchOrgans(query: string): OrganInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return HUMAN_ORGANS;
  return HUMAN_ORGANS.filter((organ) => {
    const sysName = BODY_SYSTEM_MAP[organ.system]?.name.toLowerCase() || '';
    return (
      organ.name.toLowerCase().includes(q) ||
      organ.latinName.toLowerCase().includes(q) ||
      sysName.includes(q) ||
      organ.searchKeywords.some((k) => k.toLowerCase().includes(q)) ||
      organ.gradeContent.g4_6.summary.toLowerCase().includes(q)
    );
  });
}

export function getOrgansBySystem(system: BodySystemId | 'all'): OrganInfo[] {
  if (system === 'all') return HUMAN_ORGANS;
  return HUMAN_ORGANS.filter((o) => o.system === system);
}
