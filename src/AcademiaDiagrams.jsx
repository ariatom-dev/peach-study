import React from 'react';

const FONT_SANS = 'var(--sans)';
const FONT_SERIF = 'var(--serif)';

function SvgFrame({ viewBox = '0 0 360 210', label, children }) {
  return (
    <svg
      viewBox={viewBox}
      className="aca-svg"
      role="img"
      aria-label={label}
      xmlns="http://www.w3.org/2000/svg"
    >
      {children}
    </svg>
  );
}

export function AreaBadgeArt({ areaId }) {
  switch (areaId) {
    case 'anatomy':
      return (
        <SvgFrame viewBox="0 0 120 84" label="Anatomy wave and chambers preview">
          <rect x="10" y="14" width="100" height="56" rx="14" fill="var(--accent-soft)" stroke="var(--line)" />
          <path
            d="M18 46 H36 L44 26 L53 60 L62 34 L70 46 H102"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="88" cy="27" r="4" fill="var(--accent)" opacity="0.7" />
        </SvgFrame>
      );
    case 'biochemistry':
      return (
        <SvgFrame viewBox="0 0 120 84" label="Biochemistry molecular hexagon preview">
          <rect x="10" y="14" width="100" height="56" rx="14" fill="var(--accent-soft)" stroke="var(--line)" />
          <polygon
            points="44,27 57,34.5 57,49.5 44,57 31,49.5 31,34.5"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.2"
          />
          <polygon
            points="70,27 83,34.5 83,49.5 70,57 57,49.5 57,34.5"
            fill="none"
            stroke="var(--ink-2)"
            strokeWidth="1.8"
            strokeDasharray="3 2"
          />
          <circle cx="44" cy="42" r="3.2" fill="var(--accent)" />
          <circle cx="83" cy="34.5" r="3" fill="var(--ok)" />
        </SvgFrame>
      );
    case 'space':
      return (
        <SvgFrame viewBox="0 0 120 84" label="Space orbits preview">
          <rect x="10" y="14" width="100" height="56" rx="14" fill="var(--accent-soft)" stroke="var(--line)" />
          <ellipse cx="60" cy="42" rx="36" ry="15" transform="rotate(-14 60 42)" fill="none" stroke="var(--muted)" strokeWidth="1.3" strokeDasharray="3 3" />
          <ellipse cx="60" cy="42" rx="22" ry="9" transform="rotate(-14 60 42)" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
          <circle cx="60" cy="42" r="6.5" fill="var(--accent)" />
          <circle cx="88" cy="32" r="3.4" fill="var(--ink)" />
          <circle cx="34" cy="48" r="2.2" fill="var(--muted)" />
        </SvgFrame>
      );
    case 'philosophy':
    default:
      return (
        <SvgFrame viewBox="0 0 120 84" label="Philosophy concentric inquiry preview">
          <rect x="10" y="14" width="100" height="56" rx="14" fill="var(--accent-soft)" stroke="var(--line)" />
          <circle cx="51" cy="42" r="15" fill="none" stroke="var(--accent)" strokeWidth="1.9" />
          <circle cx="69" cy="42" r="15" fill="none" stroke="var(--ink-2)" strokeWidth="1.9" />
          <circle cx="60" cy="42" r="3" fill="var(--accent)" />
        </SvgFrame>
      );
  }
}

export default function AcademiaDiagram({ id }) {
  switch (id) {
    case 'cardiac-cycle':
      return (
        <SvgFrame viewBox="0 0 360 218" label="Cardiac cycle pressure curves and valve phases">
          {/* Phase bands */}
          <rect x="34" y="16" width="84" height="148" rx="10" fill="var(--surface-2)" opacity="0.55" />
          <rect x="122" y="16" width="110" height="148" rx="10" fill="var(--accent-soft)" />
          <rect x="236" y="16" width="106" height="148" rx="10" fill="var(--surface-2)" opacity="0.55" />

          <text x="76" y="32" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--muted)">DIASTOLE</text>
          <text x="177" y="32" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--accent)">SYSTOLE (EJECTION)</text>
          <text x="289" y="32" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--muted)">RELAXATION</text>

          {/* Axes */}
          <line x1="34" y1="164" x2="342" y2="164" stroke="var(--line)" strokeWidth="1.2" />
          <line x1="34" y1="38" x2="34" y2="164" stroke="var(--line)" strokeWidth="1.2" />
          <text x="16" y="106" textAnchor="middle" transform="rotate(-90 16 106)" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">mmHg</text>

          {/* Aortic pressure */}
          <path
            d="M34 86 Q90 92 138 94 Q175 48 214 68 L224 77 L232 72 Q284 82 340 90"
            fill="none"
            stroke="var(--ink-2)"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <text x="286" y="70" fontFamily={FONT_SANS} fontSize="9" fill="var(--ink-2)">Aortic</text>

          {/* Left ventricular pressure */}
          <path
            d="M34 152 Q86 152 114 146 L138 94 Q175 44 218 72 L244 152 Q290 156 340 152"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="176" y="128" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--accent)">Ventricular</text>

          {/* Valve cues */}
          <circle cx="118" cy="145" r="4.5" fill="var(--accent)" />
          <text x="118" y="182" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">S1 · AV shut</text>

          <circle cx="224" cy="77" r="4.5" fill="var(--ok)" />
          <text x="224" y="182" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ok)">S2 · SL shut</text>

          <text x="176" y="204" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">
            ~120 mmHg systolic peak · ~80 mmHg aortic diastolic floor
          </text>
        </SvgFrame>
      );

    case 'alveolus':
      return (
        <SvgFrame viewBox="0 0 360 218" label="Alveolus and capillary gas exchange diagram">
          {/* Alveolar lumen */}
          <rect x="20" y="20" width="194" height="174" rx="28" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="117" y="46" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" letterSpacing="0.08em" fill="var(--muted)">ALVEOLAR AIR</text>
          <text x="117" y="64" textAnchor="middle" fontFamily={FONT_SERIF} fontSize="14" fill="var(--ink)">PO₂ ≈ 104 mmHg</text>
          <text x="117" y="83" textAnchor="middle" fontFamily={FONT_SERIF} fontSize="13" fill="var(--muted)">PCO₂ ≈ 40 mmHg</text>

          {/* Type II pneumocyte */}
          <rect x="34" y="136" width="66" height="36" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.3" />
          <text x="67" y="152" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fontWeight="600" fill="var(--accent)">Type II Cell</text>
          <text x="67" y="164" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8" fill="var(--muted)">Surfactant</text>

          {/* Diffusion barrier */}
          <rect x="220" y="26" width="12" height="162" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.2" />
          <text x="226" y="206" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fill="var(--accent)">~0.5 µm membrane</text>

          {/* Capillary */}
          <rect x="240" y="20" width="98" height="174" rx="28" fill="var(--bg)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="289" y="46" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" letterSpacing="0.08em" fill="var(--muted)">CAPILLARY</text>

          {/* RBCs */}
          <ellipse cx="289" cy="84" rx="22" ry="12" fill="var(--danger)" opacity="0.24" stroke="var(--danger)" strokeWidth="1.5" />
          <ellipse cx="289" cy="120" rx="22" ry="12" fill="var(--danger)" opacity="0.24" stroke="var(--danger)" strokeWidth="1.5" />
          <ellipse cx="289" cy="156" rx="22" ry="12" fill="var(--danger)" opacity="0.24" stroke="var(--danger)" strokeWidth="1.5" />
          <text x="289" y="88" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--ink)">RBC</text>
          <text x="289" y="124" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--ink)">Hb + O₂</text>

          {/* Gas arrows */}
          <path d="M180 100 H264" stroke="var(--ok)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M257 95 L265 100 L257 105" fill="none" stroke="var(--ok)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <text x="150" y="104" textAnchor="end" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ok)">O₂ in</text>

          <path d="M264 138 H180" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M187 133 L179 138 L187 143" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <text x="150" y="142" textAnchor="end" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--accent)">CO₂ out</text>
        </SvgFrame>
      );

    case 'nephron':
      return (
        <SvgFrame viewBox="0 0 360 220" label="Nephron segments and countercurrent flow">
          {/* Cortex / Medulla divider */}
          <rect x="16" y="14" width="328" height="86" rx="14" fill="var(--surface-2)" opacity="0.45" />
          <rect x="16" y="106" width="328" height="98" rx="14" fill="var(--accent-soft)" opacity="0.5" />
          <text x="28" y="32" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--muted)">CORTEX · ~300 mOsm</text>
          <text x="28" y="194" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--accent)">MEDULLA · up to 1200 mOsm</text>

          {/* Glomerulus + Bowman's */}
          <circle cx="54" cy="62" r="18" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2" />
          <circle cx="54" cy="62" r="9" fill="var(--danger)" opacity="0.35" stroke="var(--danger)" strokeWidth="1.5" />
          <text x="54" y="92" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fontWeight="600" fill="var(--ink)">Glomerulus</text>

          {/* Tubule path */}
          <path
            d="M72 62 H126 C140 62 144 74 144 90 V160 C144 176 168 176 168 160 V70 C168 54 186 54 206 54 H268 C286 54 292 68 292 84 V178"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.22"
          />
          <path
            d="M72 62 H126 C140 62 144 74 144 90 V160 C144 176 168 176 168 160 V70 C168 54 186 54 206 54 H268 C286 54 292 68 292 84 V178"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Segment badges */}
          <rect x="86" y="34" width="44" height="18" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="108" y="46" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fontWeight="600" fill="var(--ink)">PCT</text>

          <text x="114" y="134" textAnchor="end" fontFamily={FONT_SANS} fontSize="8.5" fill="var(--ok)">H₂O out ↓</text>
          <text x="180" y="134" fontFamily={FONT_SANS} fontSize="8.5" fill="var(--accent)">Na⁺/Cl⁻ out ↑</text>

          <rect x="208" y="30" width="44" height="18" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="230" y="42" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fontWeight="600" fill="var(--ink)">DCT</text>

          <text x="304" y="128" fontFamily={FONT_SANS} fontSize="8.5" fontWeight="600" fill="var(--ink)">Collecting</text>
          <text x="304" y="140" fontFamily={FONT_SANS} fontSize="8" fill="var(--muted)">Duct (ADH)</text>
        </SvgFrame>
      );

    case 'sarcomere':
      return (
        <SvgFrame viewBox="0 0 360 210" label="Sarcomere sliding filament structure">
          {/* Z-discs */}
          <rect x="34" y="38" width="8" height="120" rx="4" fill="var(--ink)" />
          <rect x="318" y="38" width="8" height="120" rx="4" fill="var(--ink)" />
          <text x="38" y="28" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Z-disc</text>
          <text x="322" y="28" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Z-disc</text>

          {/* M-line */}
          <line x1="180" y1="42" x2="180" y2="154" stroke="var(--muted)" strokeWidth="2" strokeDasharray="4 3" />
          <text x="180" y="28" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">M-line</text>

          {/* Actin thin filaments */}
          {[56, 86, 116, 146].map((y) => (
            <React.Fragment key={y}>
              <line x1="42" y1={y} x2="146" y2={y} stroke="var(--ink-2)" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="214" y1={y} x2="318" y2={y} stroke="var(--ink-2)" strokeWidth="2.8" strokeLinecap="round" />
            </React.Fragment>
          ))}

          {/* Myosin thick filaments */}
          {[71, 101, 131].map((y) => (
            <rect key={y} x="102" y={y - 4.5} width="156" height="9" rx="4.5" fill="var(--accent)" />
          ))}

          {/* Brackets */}
          <line x1="102" y1="170" x2="258" y2="170" stroke="var(--accent)" strokeWidth="1.8" />
          <text x="180" y="185" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--accent)">A-band (constant width)</text>

          <text x="72" y="185" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">I-band</text>
          <text x="288" y="185" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">I-band</text>
          <text x="180" y="202" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">
            Actin slides inward → ← H-zone &amp; I-band narrow
          </text>
        </SvgFrame>
      );

    case 'respiration':
      return (
        <SvgFrame viewBox="0 0 360 218" label="Cellular respiration pathway from cytosol to mitochondria">
          {/* Cytosol box */}
          <rect x="16" y="20" width="104" height="176" rx="18" fill="var(--surface-2)" stroke="var(--line)" />
          <text x="68" y="42" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--muted)">CYTOSOL</text>
          <rect x="28" y="56" width="80" height="34" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="68" y="77" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ink)">Glucose (6C)</text>

          <line x1="68" y1="92" x2="68" y2="118" stroke="var(--accent)" strokeWidth="2" />
          <text x="68" y="109" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fontWeight="600" fill="var(--accent)">Glycolysis</text>

          <rect x="28" y="122" width="80" height="34" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="68" y="143" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ink)">2 Pyruvate</text>
          <text x="68" y="176" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--ok)">+2 ATP · +2 NADH</text>

          {/* Mitochondrion box */}
          <rect x="132" y="20" width="212" height="176" rx="28" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
          <text x="238" y="42" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--accent)">MITOCHONDRION</text>

          {/* Arrow into mito */}
          <path d="M108 139 H150" stroke="var(--ink)" strokeWidth="2" strokeDasharray="3 2" />

          {/* Krebs */}
          <circle cx="192" cy="110" r="34" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2" />
          <text x="192" y="106" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Citric Acid</text>
          <text x="192" y="119" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Cycle</text>
          <text x="192" y="160" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fill="var(--muted)">NADH · FADH₂ · CO₂</text>

          {/* ETC */}
          <rect x="248" y="64" width="80" height="90" rx="16" fill="var(--bg)" stroke="var(--ok)" strokeWidth="1.8" />
          <text x="288" y="88" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">ETC &amp;</text>
          <text x="288" y="101" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">ATP Synthase</text>
          <text x="288" y="124" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">O₂ → H₂O</text>
          <text x="288" y="142" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ok)">~26–28 ATP</text>

          <line x1="226" y1="110" x2="246" y2="110" stroke="var(--accent)" strokeWidth="2" />
          <text x="238" y="182" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--ink)">Total yield ≈ 30–32 ATP / glucose</text>
        </SvgFrame>
      );

    case 'enzyme-energy':
      return (
        <SvgFrame viewBox="0 0 360 214" label="Activation energy curve with and without enzyme">
          <line x1="40" y1="172" x2="334" y2="172" stroke="var(--line)" strokeWidth="1.4" />
          <line x1="40" y1="24" x2="40" y2="172" stroke="var(--line)" strokeWidth="1.4" />
          <text x="22" y="98" textAnchor="middle" transform="rotate(-90 22 98)" fontFamily={FONT_SANS} fontSize="9.5" fill="var(--muted)">Free Energy (G)</text>
          <text x="188" y="194" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fill="var(--muted)">Reaction Coordinate</text>

          {/* Baseline dashed levels */}
          <line x1="40" y1="104" x2="110" y2="104" stroke="var(--line)" strokeDasharray="3 3" />
          <line x1="240" y1="146" x2="326" y2="146" stroke="var(--line)" strokeDasharray="3 3" />

          {/* Uncatalyzed */}
          <path d="M54 104 C104 104 128 30 176 30 C224 30 246 146 314 146" fill="none" stroke="var(--muted)" strokeWidth="2" strokeDasharray="5 4" />
          <text x="176" y="23" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fill="var(--muted)">Uncatalyzed Ea</text>

          {/* Catalyzed */}
          <path d="M54 104 C108 104 134 68 176 68 C218 68 242 146 314 146" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
          <text x="176" y="88" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--accent)">Enzyme-catalyzed Ea</text>

          {/* Delta G marker */}
          <line x1="296" y1="104" x2="296" y2="146" stroke="var(--ok)" strokeWidth="2" />
          <text x="304" y="128" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ok)">ΔG unchanged</text>

          <text x="72" y="122" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Reactants</text>
          <text x="292" y="162" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Products</text>
        </SvgFrame>
      );

    case 'protein-folding':
      return (
        <SvgFrame viewBox="0 0 360 214" label="Protein folding funnel and structural hierarchy">
          {/* Funnel shape */}
          <path
            d="M46 34 C90 42 126 112 144 166 C150 182 184 182 190 166 C208 112 244 42 288 34"
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="167" cy="34" rx="121" ry="12" fill="var(--surface-2)" stroke="var(--line)" />
          <text x="167" y="38" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--muted)">Unfolded Polypeptide (High Entropy)</text>

          {/* Native state dot */}
          <circle cx="167" cy="166" r="10" fill="var(--ok)" opacity="0.28" stroke="var(--ok)" strokeWidth="2" />
          <circle cx="167" cy="166" r="4" fill="var(--ok)" />
          <text x="167" y="198" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ok)">Native 3D Fold (Lowest Free Energy)</text>

          {/* Hierarchy badges on right */}
          {[
            ['1°', 'Sequence'],
            ['2°', 'α-Helix / β-Sheet'],
            ['3°', '3D Domain'],
            ['4°', 'Subunit Complex'],
          ].map(([lvl, txt], idx) => (
            <g key={lvl} transform={`translate(242, ${60 + idx * 30})`}>
              <rect x="0" y="0" width="106" height="23" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="10" y="15" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--accent)">{lvl}</text>
              <text x="29" y="15" fontFamily={FONT_SANS} fontSize="9" fill="var(--ink)">{txt}</text>
            </g>
          ))}
        </SvgFrame>
      );

    case 'solar-system':
      return (
        <SvgFrame viewBox="0 0 360 210" label="Solar system architecture inside and beyond the frost line">
          {/* Sun glow */}
          <circle cx="24" cy="105" r="34" fill="var(--accent)" opacity="0.18" />
          <circle cx="18" cy="105" r="22" fill="var(--accent)" />

          {/* Frost line */}
          <line x1="176" y1="22" x2="176" y2="184" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="176" y="16" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fontWeight="600" fill="var(--accent)">FROST LINE / ASTEROID BELT</text>

          {/* Planets */}
          {[
            { name: 'Me', x: 56, r: 3.5, c: 'var(--muted)' },
            { name: 'V', x: 78, r: 5.5, c: '#d9a467' },
            { name: 'E', x: 104, r: 6, c: '#5b8fd9' },
            { name: 'Ma', x: 130, r: 4.5, c: '#c9644a' },
            { name: 'Jupiter', x: 208, r: 16, c: '#d89e6c' },
            { name: 'Saturn', x: 254, r: 12, c: '#dfc785', ring: true },
            { name: 'U', x: 294, r: 8.5, c: '#7cc5c9' },
            { name: 'N', x: 326, r: 8.5, c: '#5a7bd8' },
          ].map((p) => (
            <g key={p.name}>
              {p.ring && (
                <ellipse cx={p.x} cy="105" rx="22" ry="6" transform={`rotate(-18 ${p.x} 105)`} fill="none" stroke="var(--ink-2)" strokeWidth="2" opacity="0.7" />
              )}
              <circle cx={p.x} cy="105" r={p.r} fill={p.c} />
              <text x={p.x} y={136} textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fill="var(--ink-2)">{p.name}</text>
            </g>
          ))}

          <text x="95" y="176" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--muted)">Rocky Terrestrial (0.4–1.5 AU)</text>
          <text x="266" y="176" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--muted)">Gas &amp; Ice Giants (5.2–30 AU)</text>
        </SvgFrame>
      );

    case 'hr-diagram':
      return (
        <SvgFrame viewBox="0 0 360 218" label="Hertzsprung-Russell diagram">
          <rect x="44" y="20" width="292" height="152" rx="14" fill="var(--surface-2)" opacity="0.45" stroke="var(--line)" />
          <text x="20" y="98" textAnchor="middle" transform="rotate(-90 20 98)" fontFamily={FONT_SANS} fontSize="9.5" fill="var(--muted)">Luminosity (L / L☉)</text>

          {/* Main sequence */}
          <path d="M68 42 C128 76 218 118 312 156" fill="none" stroke="var(--accent)" strokeWidth="14" strokeLinecap="round" opacity="0.22" />
          <path d="M68 42 C128 76 218 118 312 156" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
          <text x="150" y="114" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--accent)" transform="rotate(21 150 114)">MAIN SEQUENCE</text>

          {/* Supergiants & Red Giants */}
          <ellipse cx="222" cy="40" rx="74" ry="12" fill="var(--danger)" opacity="0.16" stroke="var(--danger)" strokeWidth="1.2" />
          <text x="222" y="43" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--danger)">Supergiants</text>

          <ellipse cx="272" cy="78" rx="44" ry="16" fill="var(--danger)" opacity="0.14" stroke="var(--danger)" strokeWidth="1.2" />
          <text x="272" y="81" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--danger)">Red Giants</text>

          {/* White dwarfs */}
          <ellipse cx="116" cy="148" rx="44" ry="12" fill="var(--ink-2)" opacity="0.12" stroke="var(--ink-2)" strokeWidth="1.2" />
          <text x="116" y="151" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--ink)">White Dwarfs</text>

          {/* Sun marker */}
          <circle cx="196" cy="108" r="5" fill="var(--accent)" stroke="var(--bg)" strokeWidth="1.5" />
          <text x="196" y="96" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--ink)">Sun (G2V)</text>

          {/* Spectral classes */}
          {['O', 'B', 'A', 'F', 'G', 'K', 'M'].map((sp, i) => (
            <text key={sp} x={68 + i * 40} y="188" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--muted)">{sp}</text>
          ))}
          <text x="190" y="205" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">← Hotter (30,000 K) · Surface Temp · Cooler (3,000 K) →</text>
        </SvgFrame>
      );

    case 'exoplanet-transit':
      return (
        <SvgFrame viewBox="0 0 360 218" label="Exoplanet transit light curve diagram">
          {/* Star and transiting planet */}
          <circle cx="180" cy="54" r="34" fill="var(--accent)" opacity="0.88" />
          <line x1="70" y1="54" x2="290" y2="54" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="1.2" />
          <circle cx="180" cy="54" r="8" fill="var(--bg)" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="236" y="42" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">Planet transit →</text>

          {/* Light curve */}
          <line x1="42" y1="176" x2="324" y2="176" stroke="var(--line)" strokeWidth="1.2" />
          <path
            d="M44 118 H134 C144 118 148 158 158 158 H202 C212 158 216 118 226 118 H318"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="180" y1="118" x2="180" y2="158" stroke="var(--ok)" strokeWidth="1.6" strokeDasharray="3 2" />
          <text x="188" y="142" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--ok)">Depth ∝ (Rp / R★)²</text>
          <text x="180" y="196" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fill="var(--muted)">Observed Star Brightness vs. Time</text>
        </SvgFrame>
      );

    case 'cosmology-redshift':
      return (
        <SvgFrame viewBox="0 0 360 212" label="Cosmological redshift and cosmic energy budget">
          {/* Expanding wave */}
          <rect x="20" y="20" width="320" height="106" rx="16" fill="var(--surface-2)" opacity="0.5" stroke="var(--line)" />
          <text x="36" y="40" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--ink-2)">EMITTED (SHORT λ)</text>
          <text x="324" y="40" textAnchor="end" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--danger)">OBSERVED (STRETCHED λ)</text>
          <path
            d="M36 78 Q42 54 48 78 T60 78 T72 78 T86 78 Q94 54 102 78 T120 78 Q132 54 144 78 T172 78 Q190 54 208 78 T252 78 Q276 54 300 78 T324 78"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <text x="180" y="114" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">Space expands while light travels → wavelength stretches</text>

          {/* Cosmic budget bar */}
          <text x="20" y="148" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Cosmic Mass–Energy Budget</text>
          <rect x="20" y="158" width="218" height="20" rx="6" fill="var(--accent)" opacity="0.82" />
          <rect x="241" y="158" width="84" height="20" rx="6" fill="var(--ink-2)" opacity="0.72" />
          <rect x="328" y="158" width="14" height="20" rx="5" fill="var(--ok)" />

          <text x="24" y="196" fontFamily={FONT_SANS} fontSize="8.8" fontWeight="600" fill="var(--accent)">68% Dark Energy</text>
          <text x="172" y="196" fontFamily={FONT_SANS} fontSize="8.8" fontWeight="600" fill="var(--ink-2)">27% Dark Matter</text>
          <text x="340" y="196" textAnchor="end" fontFamily={FONT_SANS} fontSize="8.8" fontWeight="600" fill="var(--ok)">5% Atoms</text>
        </SvgFrame>
      );

    case 'jtb-venn':
      return (
        <SvgFrame viewBox="0 0 360 214" label="Justified True Belief Venn diagram">
          <circle cx="144" cy="96" r="54" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2" />
          <circle cx="216" cy="96" r="54" fill="var(--surface-2)" opacity="0.7" stroke="var(--ink-2)" strokeWidth="2" />
          <circle cx="180" cy="144" r="54" fill="var(--ok)" opacity="0.14" stroke="var(--ok)" strokeWidth="2" />

          <text x="112" y="72" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--accent)">Belief</text>
          <text x="248" y="72" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ink-2)">Truth</text>
          <text x="180" y="182" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ok)">Justification</text>

          <circle cx="180" cy="112" r="6" fill="var(--ink)" />
          <text x="180" y="101" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">JTB</text>
          <text x="180" y="206" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.8" fill="var(--muted)">
            Gettier cases challenge whether JTB alone suffices when truth aligns by luck
          </text>
        </SvgFrame>
      );

    case 'ethics-triad':
      return (
        <SvgFrame viewBox="0 0 360 214" label="Three frameworks of normative ethics">
          <polygon points="180,38 72,168 288,168" fill="var(--accent-soft)" stroke="var(--line)" strokeWidth="1.8" strokeLinejoin="round" />

          {[
            { x: 180, y: 38, title: 'Deontology', sub: 'Duty & Universal Rules' },
            { x: 76, y: 168, title: 'Virtue Ethics', sub: 'Character & Flourishing' },
            { x: 284, y: 168, title: 'Consequentialism', sub: 'Net Outcomes & Utility' },
          ].map((node) => (
            <g key={node.title}>
              <rect x={node.x - 62} y={node.y - 20} width="124" height="40" rx="12" fill="var(--bg)" stroke="var(--accent)" strokeWidth="1.6" />
              <text x={node.x} y={node.y - 2} textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ink)">{node.title}</text>
              <text x={node.x} y={node.y + 11} textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.5" fill="var(--muted)">{node.sub}</text>
            </g>
          ))}
        </SvgFrame>
      );

    case 'mind-body':
      return (
        <SvgFrame viewBox="0 0 360 212" label="Mind-body positions comparison">
          <rect x="20" y="24" width="150" height="156" rx="16" fill="var(--surface-2)" stroke="var(--line)" />
          <text x="95" y="46" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--ink)">Substance Dualism</text>
          <rect x="44" y="64" width="102" height="32" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="95" y="84" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fill="var(--accent)">Non-physical Mind</text>
          <line x1="95" y1="98" x2="95" y2="122" stroke="var(--danger)" strokeDasharray="3 2" strokeWidth="1.8" />
          <text x="104" y="114" fontFamily={FONT_SANS} fontSize="8.5" fill="var(--danger)">?</text>
          <rect x="44" y="124" width="102" height="32" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="95" y="144" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fill="var(--ink-2)">Physical Brain</text>

          <rect x="190" y="24" width="150" height="156" rx="16" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="265" y="46" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--accent)">Physicalism / Functionalism</text>
          <circle cx="265" cy="112" r="42" fill="var(--bg)" stroke="var(--ok)" strokeWidth="1.8" />
          <text x="265" y="106" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9.5" fontWeight="600" fill="var(--ink)">Neural Process</text>
          <text x="265" y="122" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--ok)">≡ Mental States</text>
          <text x="180" y="198" textAnchor="middle" fontFamily={FONT_SANS} fontSize="8.8" fill="var(--muted)">
            Qualia (“what it is like”) remains the central puzzle for physical accounts
          </text>
        </SvgFrame>
      );

    case 'stoic-control':
    default:
      return (
        <SvgFrame viewBox="0 0 360 214" label="Stoic dichotomy of control concentric rings">
          <circle cx="180" cy="104" r="88" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="1.6" strokeDasharray="5 4" />
          <circle cx="180" cy="104" r="50" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.2" />

          <text x="180" y="96" textAnchor="middle" fontFamily={FONT_SANS} fontSize="10" fontWeight="600" fill="var(--accent)">UP TO US</text>
          <text x="180" y="111" textAnchor="middle" fontFamily={FONT_SERIF} fontSize="11.5" fill="var(--ink)">Judgments · Choices</text>
          <text x="180" y="125" textAnchor="middle" fontFamily={FONT_SERIF} fontSize="11.5" fill="var(--ink)">Intentions</text>

          <text x="180" y="34" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fontWeight="600" fill="var(--muted)">NOT UP TO US</text>
          <text x="180" y="176" textAnchor="middle" fontFamily={FONT_SANS} fontSize="9" fill="var(--muted)">Outcomes · Reputation · Weather</text>
        </SvgFrame>
      );
  }
}
