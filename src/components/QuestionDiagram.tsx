import { DiagramId } from '../data/questions';

interface QuestionDiagramProps {
  diagramId: DiagramId;
}

export function QuestionDiagram({ diagramId }: QuestionDiagramProps) {
  return (
    <div
      className="my-5 flex items-center justify-center rounded-xl border border-slate-200/80 bg-white p-5"
      role="img"
      aria-label={`Geometric diagram for ${diagramId.replace('-', ' ')}`}
    >
      {diagramId === 'stacked-squares' && (
        <svg width="220" height="220" viewBox="0 0 220 220" className="max-w-full">
          <rect x="20" y="10" width="180" height="180" fill="#94A3B8" stroke="#0F172A" strokeWidth="2" />
          <rect x="20" y="28" width="162" height="162" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <rect x="20" y="64" width="126" height="126" fill="#94A3B8" stroke="#0F172A" strokeWidth="2" />
          <rect x="20" y="118" width="72" height="72" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text x="52" y="207" fontSize="13" fontWeight="700" fill="#0F172A">4</text>
          <text x="112" y="207" fontSize="13" fontWeight="700" fill="#0F172A">7</text>
          <text x="164" y="207" fontSize="13" fontWeight="700" fill="#0F172A">9</text>
          <text x="188" y="207" fontSize="13" fontWeight="700" fill="#0F172A">10</text>
        </svg>
      )}

      {diagramId === 'coord-triangle' && (
        <svg width="250" height="180" viewBox="0 0 250 180" className="max-w-full">
          <line x1="25" y1="152" x2="235" y2="152" stroke="#64748B" strokeWidth="1.5" />
          <line x1="25" y1="152" x2="25" y2="14" stroke="#64748B" strokeWidth="1.5" />
          <line x1="25" y1="102" x2="230" y2="102" stroke="#CBD5E1" strokeDasharray="4,4" />
          <polygon
            points="85,102 188,102 52,36"
            fill="rgba(16,185,129,0.22)"
            stroke="#059669"
            strokeWidth="2.5"
          />
          <line x1="52" y1="36" x2="52" y2="102" stroke="#D97706" strokeWidth="2" strokeDasharray="4,3" />
          <circle cx="85" cy="102" r="4" fill="#0F172A" />
          <text x="70" y="121" fontSize="12" fontWeight="700" fill="#0F172A">A(5, 7)</text>
          <circle cx="188" cy="102" r="4" fill="#0F172A" />
          <text x="168" y="121" fontSize="12" fontWeight="700" fill="#0F172A">B(11, 7)</text>
          <circle cx="52" cy="36" r="4" fill="#0F172A" />
          <text x="60" y="34" fontSize="12" fontWeight="700" fill="#0F172A">C(3, y)</text>
          <text x="58" y="74" fontSize="11" fontWeight="700" fill="#B45309">h = y − 7</text>
        </svg>
      )}

      {diagramId === 'tiled-room' && (
        <svg width="260" height="190" viewBox="0 0 260 190" className="max-w-full">
          <rect x="26" y="24" width="208" height="140" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2" />
          <rect x="44" y="42" width="172" height="104" fill="#D1FAE5" stroke="#059669" strokeWidth="2" strokeDasharray="5,3" />
          <text x="130" y="16" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">16 ft (outer)</text>
          <text x="12" y="96" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A" transform="rotate(-90 12 96)">12 ft</text>
          <text x="130" y="91" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">Inner Area (2×2 tiles)</text>
          <text x="130" y="108" textAnchor="middle" fontSize="11" fontWeight="600" fill="#047857">1-ft border on all 4 sides</text>
        </svg>
      )}

      {diagramId === 'chess-grid' && (
        <svg width="174" height="174" viewBox="0 0 174 174" className="max-w-full">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const isCenter = r === 1 && c === 1;
              const isCorner = (r === 0 || r === 2) && (c === 0 || c === 2);
              const fill = isCenter ? '#FEE2E2' : isCorner ? '#DBEAFE' : '#FEF3C7';
              const textFill = isCenter ? '#991B1B' : isCorner ? '#1E40AF' : '#92400E';
              const label = isCenter ? 'Mid' : isCorner ? 'C' : 'E';
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={12 + c * 50}
                    y={12 + r * 50}
                    width="50"
                    height="50"
                    fill={fill}
                    stroke="#0F172A"
                    strokeWidth="2"
                  />
                  <text
                    x={37 + c * 50}
                    y={42 + r * 50}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={textFill}
                  >
                    {label}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      )}

      {diagramId === 'concentric-circles' && (
        <svg width="210" height="210" viewBox="0 0 210 210" className="max-w-full">
          <circle cx="105" cy="105" r="84" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <path
            d="M 105 105 L 189 105 A 84 84 0 0 0 79 25 Z"
            fill="#94A3B8"
            stroke="#0F172A"
            strokeWidth="1.5"
          />
          <circle cx="105" cy="105" r="56" fill="#94A3B8" stroke="#0F172A" strokeWidth="2" />
          <circle cx="105" cy="105" r="28" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <line x1="105" y1="105" x2="189" y2="105" stroke="#0F172A" strokeWidth="1.5" strokeDasharray="3,3" />
          <line x1="105" y1="105" x2="79" y2="25" stroke="#0F172A" strokeWidth="1.5" strokeDasharray="3,3" />
          <circle cx="105" cy="105" r="3" fill="#0F172A" />
          <text x="93" y="120" fontSize="12" fontWeight="700" fill="#0F172A">O</text>
          <text x="193" y="109" fontSize="12" fontWeight="700" fill="#0F172A">C</text>
          <text x="69" y="20" fontSize="12" fontWeight="700" fill="#0F172A">B</text>
        </svg>
      )}

      {diagramId === 'airplane-seats' && (
        <svg width="240" height="162" viewBox="0 0 240 162" className="max-w-full">
          <rect x="24" y="10" width="192" height="130" rx="14" fill="#F1F5F9" stroke="#334155" strokeWidth="2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={48 + c * 52}
                y={22 + r * 28}
                width="38"
                height="20"
                rx="4"
                fill="#DBEAFE"
                stroke="#1E40AF"
                strokeWidth="1.5"
              />
            ))
          )}
          <text x="120" y="156" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
            4 rows × 3 seats = 12 seats (4 empty)
          </text>
        </svg>
      )}
    </div>
  );
}
