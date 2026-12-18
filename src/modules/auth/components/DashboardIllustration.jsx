import {
  BARS,
  CHECKS,
  ILLUSTRATION_SIZE,
  MILESTONE_BAR,
  RING,
  SPRITES,
  STAT_CARDS,
} from '@/modules/auth/components/illustrationLayout'

const { width: W, height: H } = ILLUSTRATION_SIZE
const pctX = (x) => `${(x / W) * 100}%`
const pctY = (y) => `${(y / H) * 100}%`
const cqw = (px) => `${(px / W) * 100}cqw`

// Position and size of a box (picture pixels) as percentages of the picture.
function boxStyle([x0, y0, x1, y1], extra) {
  return {
    left: pctX(x0),
    top: pctY(y0),
    width: `${((x1 - x0 + 1) / W) * 100}%`,
    height: `${((y1 - y0 + 1) / H) * 100}%`,
    ...extra,
  }
}

// Inter: the cap top sits 0.137 em below the top of a line box with
// line-height 1, so a glyph box can be placed exactly.
function glyphStyle([x, y, capHeight], extra) {
  const size = capHeight / 0.727
  return {
    left: pctX(x - size * 0.04),
    top: pctY(y - size * 0.137),
    fontSize: cqw(size),
    ...extra,
  }
}

/**
 * The product dashboard illustration from the Figma login frame. Decorative: it
 * is a picture of a workspace, not a working dashboard, so it has no text
 * alternative and is hidden from assistive technology.
 *
 * Without `layers` it is the single exported picture. With `layers` (the
 * original picture split into a base and element sprites, see
 * assets/illustration) the same picture is rebuilt from those pieces so its
 * parts can move: cards float, numbers count up, bars and the ring fill,
 * checkmarks draw in, the milestone bar fills and the sparkle pulses. All of
 * it is CSS (login.css, "Illustration animation"); nothing animates under
 * `prefers-reduced-motion`, and the picture keeps its aspect ratio throughout,
 * so there is no layout shift.
 *
 * @param {object} props
 * @param {string} [props.src] URL of the exported single picture (fallback).
 * @param {{ base: string, sprites: Record<string, string> }} [props.layers]
 */
function DashboardIllustration({ src, layers }) {
  if (layers) return <AnimatedIllustration layers={layers} />
  return src ? <img className="login-illustration" src={src} alt="" /> : null
}

function Sprite({ id, layers, className = '', style, children }) {
  return (
    <div
      className={`illo-item ${className}`}
      style={boxStyle(SPRITES[id].box, style)}
    >
      <img src={layers.sprites[id]} alt="" draggable="false" />
      {children}
    </div>
  )
}

// A positioned child inside a sprite: coordinates are picture pixels.
function inSprite(id, x, y) {
  const [x0, y0, x1, y1] = SPRITES[id].box
  return {
    left: `${((x - x0) / (x1 - x0 + 1)) * 100}%`,
    top: `${((y - y0) / (y1 - y0 + 1)) * 100}%`,
  }
}

function AnimatedIllustration({ layers }) {
  const [rx, ry] = RING.center
  const circumference = 2 * Math.PI * RING.radius
  const arcLength = (circumference * RING.percent) / 100
  const ringBox = RING.radius + RING.stroke / 2 + 2
  return (
    <div
      className="login-illustration illo"
      aria-hidden="true"
      style={{ aspectRatio: `${W} / ${H}` }}
    >
      <img
        className="illo-base"
        src={layers.base}
        alt=""
        width={W}
        height={H}
        draggable="false"
      />

      <Sprite
        id="sparkle"
        layers={layers}
        className="illo-sparkle"
        style={{ '--d': '0.9s' }}
      />

      {BARS.map((bar, index) => (
        <span
          key={index}
          className="illo-bar"
          style={boxStyle(bar.box, {
            background: bar.color,
            '--d': `${0.5 + index * 0.14}s`,
          })}
        />
      ))}

      <svg
        className="illo-ring"
        viewBox={`${rx - ringBox} ${ry - ringBox} ${ringBox * 2} ${ringBox * 2}`}
        style={boxStyle(
          [rx - ringBox, ry - ringBox, rx + ringBox - 1, ry + ringBox - 1],
          {},
        )}
      >
        <circle
          cx={rx}
          cy={ry}
          r={RING.radius}
          fill="none"
          stroke={RING.track}
          strokeWidth={RING.stroke}
        />
        <circle
          className="illo-ring-arc"
          cx={rx}
          cy={ry}
          r={RING.radius}
          fill="none"
          stroke={RING.arc}
          strokeWidth={RING.stroke}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
          transform={`rotate(180 ${rx} ${ry})`}
          style={{ '--len': arcLength, '--circ': circumference }}
        />
      </svg>
      <span
        className="illo-count illo-pct"
        style={glyphStyle(RING.glyph, { '--to': RING.percent, '--cd': '0.7s' })}
      />

      {STAT_CARDS.map((card, index) => (
        <Sprite
          key={card.id}
          id={card.id}
          layers={layers}
          className="illo-float"
          style={{
            '--d': `${0.1 + index * 0.12}s`,
            '--float': `${5.6 + index * 0.7}s`,
            '--fd': `${index * -1.3}s`,
          }}
        >
          <span
            className="illo-count illo-stat"
            style={{
              ...inSprite(card.id, card.glyph[0], card.glyph[1]),
              fontSize: cqw(card.glyph[2] / 0.727),
              '--to': card.value,
              '--cd': `${0.5 + index * 0.12}s`,
              marginLeft: cqw(-(card.glyph[2] / 0.727) * 0.04),
              marginTop: cqw(-(card.glyph[2] / 0.727) * 0.137),
            }}
          />
        </Sprite>
      ))}

      <Sprite
        id="checklist"
        layers={layers}
        className="illo-float illo-solid"
        style={{ '--d': '0.5s', '--float': '6.6s', '--fd': '-2.2s' }}
      >
        {CHECKS.centers.map(([cx, cy], index) => (
          <svg
            key={index}
            className="illo-check"
            viewBox="-26 -26 52 52"
            style={{
              ...inSprite('checklist', cx - 26, cy - 26),
              width: `${(52 / (SPRITES.checklist.box[2] - SPRITES.checklist.box[0] + 1)) * 100}%`,
              height: `${(52 / (SPRITES.checklist.box[3] - SPRITES.checklist.box[1] + 1)) * 100}%`,
              '--cd': `${1.0 + index * 0.45}s`,
            }}
          >
            <circle
              className="illo-check-disc"
              r={CHECKS.radius}
              fill={CHECKS.color}
            />
            <path
              className="illo-check-mark"
              d="M-9 0.5 L-2.5 7 L10 -7"
              fill="none"
              stroke="#fff"
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength="1"
            />
          </svg>
        ))}
      </Sprite>

      <Sprite
        id="milestone"
        layers={layers}
        className="illo-float illo-solid"
        style={{ '--d': '0.7s', '--float': '7.2s', '--fd': '-3.4s' }}
      >
        <span
          className="illo-milestone-fill"
          style={{
            ...inSprite(
              'milestone',
              MILESTONE_BAR.box[0],
              MILESTONE_BAR.box[1],
            ),
            width: `${((MILESTONE_BAR.box[2] - MILESTONE_BAR.box[0] + 1) / (SPRITES.milestone.box[2] - SPRITES.milestone.box[0] + 1)) * 100}%`,
            height: `${((MILESTONE_BAR.box[3] - MILESTONE_BAR.box[1] + 1) / (SPRITES.milestone.box[3] - SPRITES.milestone.box[1] + 1)) * 100}%`,
            background: MILESTONE_BAR.color,
          }}
        />
      </Sprite>
    </div>
  )
}

export default DashboardIllustration
