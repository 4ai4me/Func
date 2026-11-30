import React, { useId } from 'react';

/**
 * 문제·예시용 작은 대응 그림 (두 타원 + 화살표).
 * - 교과서 그림 대신 화면에서 직접 그립니다.
 * - MappingVennDiagram과 달리 치역을 색으로 칠하거나 글로 알려 주지 않습니다(문제의 답이 드러나지 않게).
 * - pairs: [x, y] 화살표 목록. 한 원소에서 여러 화살표, 화살표 없는 원소 모두 그릴 수 있습니다.
 */
export interface MiniMappingDiagramProps {
  /** 그림 왼쪽 위에 붙일 번호 (예: '(1)') */
  label?: string;
  domainLabel?: string;
  codomainLabel?: string;
  domain: readonly string[];
  codomain: readonly string[];
  pairs: readonly (readonly [string, string])[];
  /** 두 집합 사이 화살표 위의 함수 이름 (예: 'f') */
  functionLabel?: string;
  ariaLabel: string;
}

const W = 260;
const ROW = 34;
const X_CX = 72;
const Y_CX = 188;
const RX = 34;

export function miniElementY(i: number, n: number, height: number): number {
  const top = (height - (n - 1) * ROW) / 2 + 10;
  return top + i * ROW;
}

export function MiniMappingDiagram({
  label,
  domainLabel = 'X',
  codomainLabel = 'Y',
  domain,
  codomain,
  pairs,
  functionLabel,
  ariaLabel,
}: MiniMappingDiagramProps) {
  const markerId = `mini-arrow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const n = Math.max(domain.length, codomain.length);
  const height = Math.max(180, (n - 1) * ROW + 90);
  const ry = ((n - 1) * ROW) / 2 + 24;
  const cy = height / 2 + 10;
  const yOf = (list: readonly string[], v: string) => miniElementY(list.indexOf(v), list.length, height);
  const arrows = pairs.filter(([x, y]) => domain.includes(x) && codomain.includes(y));

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full max-w-[280px] mx-auto block select-none" role="img" aria-label={ariaLabel}>
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#1e293b" />
        </marker>
      </defs>
      {label && (
        <text x={6} y={20} fontSize="15" fontWeight="700" fill="#334155">
          {label}
        </text>
      )}
      {functionLabel && (
        <g>
          <line x1={X_CX + 22} y1={18} x2={Y_CX - 22} y2={18} stroke="#1e293b" strokeWidth="1.4" markerEnd={`url(#${markerId})`} />
          <text x={(X_CX + Y_CX) / 2} y={13} textAnchor="middle" fontSize="14" fontStyle="italic" fill="#1e293b">
            {functionLabel}
          </text>
        </g>
      )}
      <text x={X_CX} y={24} textAnchor="middle" fontSize="16" fontStyle="italic" fontWeight="700" fill="#1e293b">
        {domainLabel}
      </text>
      <text x={Y_CX} y={24} textAnchor="middle" fontSize="16" fontStyle="italic" fontWeight="700" fill="#1e293b">
        {codomainLabel}
      </text>
      <ellipse cx={X_CX} cy={cy} rx={RX} ry={ry} fill="#f8fafc" stroke="#1e293b" strokeWidth="1.6" />
      <ellipse cx={Y_CX} cy={cy} rx={RX} ry={ry} fill="#f8fafc" stroke="#1e293b" strokeWidth="1.6" />
      {arrows.map(([x, y], i) => (
        <line
          key={`${x}-${y}-${i}`}
          data-arrow={`${x}->${y}`}
          x1={X_CX + 12}
          y1={yOf(domain, x)}
          x2={Y_CX - 14}
          y2={yOf(codomain, y)}
          stroke="#1e293b"
          strokeWidth="1.4"
          markerEnd={`url(#${markerId})`}
        />
      ))}
      {domain.map((x) => (
        <text key={`d-${x}`} x={X_CX} y={yOf(domain, x) + 5} textAnchor="middle" fontSize="15" fill="#0f172a">
          {x}
        </text>
      ))}
      {codomain.map((v) => (
        <text key={`c-${v}`} x={Y_CX} y={yOf(codomain, v) + 5} textAnchor="middle" fontSize="15" fontStyle="italic" fill="#0f172a">
          {v}
        </text>
      ))}
    </svg>
  );
}
