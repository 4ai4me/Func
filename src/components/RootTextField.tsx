import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';

/**
 * 근호(√)가 보이는 입력칸 (8·9차시 학생 답안)
 *
 * 글자 입력칸(input·textarea)은 글꼴 '√'만 그릴 수 있어 근호 윗줄이 없다(위가 잘린 것처럼 보임).
 * 그래서 값에 '√'가 있을 때만 입력칸 글자를 투명하게 하고, 똑같은 위치에 같은 글자를 겹쳐 그리면서
 * '√' 자리에는 근호 그림을, 근호 안 글자 위에는 윗줄을 긋는다.
 * - 입력·커서·선택·붙여넣기는 원래 입력칸이 그대로 한다(겹친 층은 누를 수 없음, 읽기 프로그램에서 숨김).
 * - 글꼴·여백·테두리는 입력칸의 계산된 스타일을 복사해 글자 위치를 맞추고, 가로·세로 스크롤도 따라간다.
 */

export type RootSegment =
  | { k: 'text'; text: string }
  | { k: 'root'; radicand: RootSegment[] };

/** '√' 뒤의 근호 안: 괄호면 짝 괄호까지(괄호 포함, 닫히지 않았으면 끝까지), 아니면 이어지는 숫자·문자 */
export function splitRoots(text: string): RootSegment[] {
  const out: RootSegment[] = [];
  let buf = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch !== '√') {
      buf += ch;
      i++;
      continue;
    }
    if (buf) out.push({ k: 'text', text: buf });
    buf = '';
    let j = i + 1;
    if (text[j] === '(') {
      let depth = 0;
      for (; j < text.length; j++) {
        if (text[j] === '(') depth++;
        else if (text[j] === ')') {
          depth--;
          if (depth === 0) {
            j++;
            break;
          }
        }
      }
    } else {
      while (j < text.length && /[0-9.a-zA-Z]/.test(text[j])) j++;
    }
    out.push({ k: 'root', radicand: splitRoots(text.slice(i + 1, j)) });
    i = j;
  }
  if (buf) out.push({ k: 'text', text: buf });
  return out;
}

const SURD_PATH = 'M 0.8 11.4 L 3.0 9.8 L 6.0 18.2 L 11.3 0.85 L 12.6 0.85';

function Segments({ segs, ink }: { segs: RootSegment[]; ink: string }) {
  return (
    <>
      {segs.map((s, i) =>
        s.k === 'text' ? (
          <React.Fragment key={i}>{s.text}</React.Fragment>
        ) : (
          <React.Fragment key={i}>
            {/* 글꼴 '√'의 폭은 그대로 두고(커서 위치 유지) 글자만 투명하게, 그 자리에 근호 그림 */}
            <span style={{ position: 'relative', color: 'transparent' }} data-root-surd>
              √
              <svg
                viewBox="0 0 12 20"
                preserveAspectRatio="none"
                style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible' }}
              >
                <path d={SURD_PATH} fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </span>
            {/* 인라인 윗테두리는 줄 높이에 영향을 주지 않아 글자 위치가 바뀌지 않음 */}
            <span style={{ borderTop: `1.5px solid ${ink}` }} data-root-body>
              <Segments segs={s.radicand} ink={ink} />
            </span>
          </React.Fragment>
        ),
      )}
    </>
  );
}

type FieldProps =
  | ({ multiline?: false } & React.InputHTMLAttributes<HTMLInputElement>)
  | ({ multiline: true } & React.TextareaHTMLAttributes<HTMLTextAreaElement>);

const COPY_PROPS = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'wordSpacing',
  'lineHeight',
  'textIndent',
  'textTransform',
  'fontVariantNumeric',
  'fontFeatureSettings',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'tabSize',
  'wordBreak',
  'overflowWrap',
  'lineBreak',
] as const;

export const RootTextField = React.forwardRef<HTMLInputElement | HTMLTextAreaElement, FieldProps & { wrapperClassName?: string; ink?: string }>(
  function RootTextField({ wrapperClassName = '', ink = '#0f172a', ...props }, forwardedRef) {
    const innerRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
    const mirrorRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const [style, setStyle] = useState<React.CSSProperties>({});
    const value = String(props.value ?? '');
    const active = value.includes('√');
    const multiline = props.multiline === true;

    const setRef = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
      innerRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    // 입력칸 스크롤을 겹친 층에 반영
    const sync = useCallback(() => {
      const el = innerRef.current;
      const c = contentRef.current;
      if (!el || !c) return;
      c.style.transform = `translate(${-el.scrollLeft}px, ${-el.scrollTop}px)`;
    }, []);

    // 글꼴·여백·크기를 입력칸에서 복사
    const measure = useCallback(() => {
      const el = innerRef.current;
      if (!el) return;
      const cs = getComputedStyle(el);
      const next: Record<string, string | number> = {};
      for (const k of COPY_PROPS) next[k] = cs[k];
      next.borderStyle = 'solid';
      next.borderColor = 'transparent';
      next.width = el.offsetWidth;
      next.height = el.offsetHeight;
      // 줄바꿈 폭: clientWidth는 테두리·스크롤바를 뺀 폭 (textarea에 스크롤바가 생기면 좁아짐)
      next['--wrap-width'] = `${el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)}px`;
      setStyle((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : (next as React.CSSProperties)));
    }, []);

    useLayoutEffect(() => {
      if (!active) return;
      measure();
      sync();
      const el = innerRef.current;
      if (!el) return;
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
      ro?.observe(el);
      // 브라우저마다 입력칸 스크롤 알림이 달라(사파리는 input의 scroll이 잘 안 옴) 여러 사건에서 맞춤
      const later = () => requestAnimationFrame(sync);
      el.addEventListener('scroll', sync);
      el.addEventListener('keyup', later);
      el.addEventListener('pointerup', later);
      el.addEventListener('focus', later);
      el.addEventListener('blur', later);
      document.addEventListener('selectionchange', later);
      return () => {
        ro?.disconnect();
        el.removeEventListener('scroll', sync);
        el.removeEventListener('keyup', later);
        el.removeEventListener('pointerup', later);
        el.removeEventListener('focus', later);
        el.removeEventListener('blur', later);
        document.removeEventListener('selectionchange', later);
      };
    }, [active, measure, sync]);

    useLayoutEffect(() => {
      if (!active) return;
      measure();
      sync();
    });

    const transparentText: React.CSSProperties = active ? { color: 'transparent', caretColor: ink } : {};
    const { multiline: _m, ...rest } = props as FieldProps & { multiline?: boolean };
    void _m;

    return (
      <div className={`relative ${wrapperClassName}`.trim()} data-root-field={active ? 'on' : 'off'}>
        {multiline ? (
          <textarea
            {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
            ref={setRef as React.Ref<HTMLTextAreaElement>}
            style={{ ...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>).style, ...transparentText }}
            onScroll={(e) => {
              sync();
              (rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>).onScroll?.(e);
            }}
          />
        ) : (
          <input
            {...(rest as React.InputHTMLAttributes<HTMLInputElement>)}
            ref={setRef as React.Ref<HTMLInputElement>}
            style={{ ...(rest as React.InputHTMLAttributes<HTMLInputElement>).style, ...transparentText }}
          />
        )}
        {active && (
          <div
            ref={mirrorRef}
            aria-hidden="true"
            data-root-mirror
            style={{
              ...style,
              position: 'absolute',
              left: 0,
              top: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              pointerEvents: 'none',
              color: ink,
              background: 'transparent',
              ...(multiline ? {} : { display: 'flex', alignItems: 'center' }),
            }}
          >
            <div
              ref={contentRef}
              style={
                multiline
                  ? { whiteSpace: 'pre-wrap', width: 'var(--wrap-width)', flexShrink: 0 }
                  : { whiteSpace: 'pre', flexShrink: 0 }
              }
            >
              <Segments segs={splitRoots(value)} ink={ink} />
              {multiline && value.endsWith('\n') ? '​' : null}
            </div>
          </div>
        )}
      </div>
    );
  },
);
