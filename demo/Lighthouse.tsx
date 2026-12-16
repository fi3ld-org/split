import { useId } from 'react'

// Procedural details use stable coordinates so that two views show the same print.
function noise(index: number) {
  const x = Math.sin(index * 47.691) * 46183.57
  return x - Math.floor(x)
}

const stars = Array.from({ length: 102 }, (_, n) => (
  <circle key={n} cx={noise(n) * 760} cy={noise(600 + n) * 186}
    r={0.45 + noise(n + 50)} opacity={0.28 + noise(n + 30) * 0.65}/>
))

const waves = Array.from({ length: 200 }, (_, n) => {
  const x = noise(n) * 760
  const y = noise(n + 500) * 154
  const width = (0.25 + noise(n + 66)) * (8 + 0.26 * y)
  return <path key={n} d={`M${x} ${316 + y}l${width} -1 -4 ${1 + y / 84}Z`}
    fill={n % 3 ? '#80bfcd' : '#0a223e'} opacity={noise(n + 50) * 0.6 + 0.1}/>
})

const reflections = Array.from({ length: 54 }, (_, n) => {
  const y = noise(n + 800) * 147
  const x = 181 + (noise(n + 10) - 0.5) * (75 + y * 0.84)
  return <path key={n} opacity={noise(n + 19) * 0.55 + 0.4}
    d={`M${x} ${314 + y}l${8 + noise(n + 21) * 41} -.8 -7 ${1 + y / 96}Z`}/>
})

export function Lighthouse() {
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`
  return (
    <svg role="img" aria-label="A striped lighthouse on a rocky point casts its beam across the golden sea at dusk."
      className="print" viewBox="0 0 760 470" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id + '-sky'} x2="0" y2="1">
          <stop stopColor="#0d2547"/><stop offset=".46" stopColor="#30567a"/>
          <stop offset=".78" stopColor="#ca806c"/><stop offset="1" stopColor="#ffcf79"/>
        </linearGradient>
        <linearGradient id={id + '-sea'} x2="0" y2="1">
          <stop stopColor="#508094"/><stop offset=".4" stopColor="#205075"/>
          <stop offset="1" stopColor="#112c49"/>
        </linearGradient>
        <linearGradient id={id + '-beam'}>
          <stop stopColor="#ffe7a4" stopOpacity=".07"/>
          <stop offset=".7" stopColor="#ffe29a" stopOpacity=".52"/>
          <stop offset="1" stopColor="#fff5c3"/>
        </linearGradient>
        <radialGradient id={id + '-glow'}>
          <stop stopColor="#ffda79"/><stop offset="1" stopColor="#fb9954" stopOpacity="0"/>
        </radialGradient>
        <filter id={id + '-grain'}>
          <feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="3" stitchTiles="stitch"/>
        </filter>
        <g id={id + '-pine'} fill="currentColor">
          <path d="M-2 0V-55L0-85 2-55 2 0Z"/>
          <path d="M0-94l-7 23 4-2-9 16 6-2-12 21 9-4-13 22 12-4-16 18 26-6 28 7-14-19 8 3-14-22 8 4-12-23 6 4-8-19 4 3Z"/>
        </g>
      </defs>

      <rect width="760" height="318" fill={paint('sky')}/>
      <g fill="#fff5c7">{stars}</g>
      <circle cx="206" cy="142" r="151" fill={paint('glow')} opacity=".38"/>
      <circle cx="206" cy="142" r="52" fill="#ffda85"/>
      <path fill="#fcb567" d="M154 145h104a52 52 0 0 1-104 0Z" opacity=".58"/>
      <g fill="#eed394" opacity=".72">
        <path d="M-7 166h104l13-4 42 3 21 6H-7ZM40 180l101-2 25 3 66 3H78ZM277 226l38-5 18 2 50-8 12 4 54 3Z"/>
        <path d="M218 156l41-4 12-4 27 3 37 2-19 3ZM526 199l67-5 23 2 45-6 56 5 64-2v7Z"/>
      </g>
      <g fill="#313f61" opacity=".75">
        <path d="m0 216 27-4 33-1 35 6 53 4H0ZM272 180l27-5 42-1 21-4 33 4 49 6ZM760 160l-48 5-23-4-38 4-56 4h165Z"/>
        <path d="M0 245l50-6 15 3 64 1 43 4H0ZM655 140l15-3 17 2 57-3 16-5v12Z"/>
      </g>
      <path d="M0 273l51-6 34 9 57 3 20 7 28-4 76 9 22-6 24 2 37-14 40-3 25-16 52 2 38-18 25 7 38-18 74 9 55-17 64 8v89H0Z"
        fill="#725465" opacity=".76"/>
      <path d="M0 272l36 4 28 13 40 1 17 7 57 9 64-3 26-5 29 1 96-20 9-5 103 11 120-29 135-13v75H0Z"
        fill="#324867"/>
      <path d="M0 287l33 4 26 9 38 1 9 4 22 2 7 6H0ZM760 251l-122 5-124 54-138-7-27 4-15 6h426Z" fill="#162f4c"/>
      <path d="M0 311h760v159H0Z" fill={paint('sea')}/>
      <path d="M0 312h760" stroke="#fddc94" strokeWidth="2"/>
      <path d="M-10 359l74-9 47 7 65-1-31 6-88-4-67 10ZM58 414l70-10 78 7-55-1-15-2ZM210 381l50-3 48 2 10 5-49-4Z"
        fill="#0b233f" opacity=".55"/>
      {waves}
      <g fill="#ffcb73">{reflections}</g>

      <g fill="none" stroke="#14233a" strokeWidth="2.4" strokeLinecap="round">
        <path d="M85 109q10-2 14 4 4-10 17-11M119 126q8-1 12 4 5-7 14-7M330 89q13-2 18 5 6-12 21-14"/>
        <path d="M313 111q6-1 10 3 4-6 10-6" strokeWidth="1.7"/>
      </g>

      <g color="#132a42">
        {[598, 621, 648, 677, 721, 748, 764].map((x, i) => (
          <use key={x} href={'#' + id + '-pine'} transform={`translate(${x} ${285 - 4 * i}) scale(${0.54 + 0.11 * i})`}/>
        ))}
      </g>
      <g stroke="#142339" strokeWidth="3" strokeLinejoin="round">
        <path d="M481 276l16-144h34l16 144Z" fill="#ffdf9a"/>
        <path d="M495 149h39l3 27h-46ZM487 207h52l4 35h-60Z" fill="#b94632" stroke="none"/>
        <path d="M515 134h16l16 142h-27Z" fill="#132c4c" stroke="none" opacity=".62"/>
        <path d="M481 276l16-144h34l16 144Z" fill="none"/>
        <path d="M491 133h46l-6 9h-34ZM490 107h48l-24-17ZM514 90V75" fill="#142339"/>
        <path d="M499 107h30v24h-30Z" fill="#ffd46a"/>
        <path d="M505 107v24m17-24v24M485 120h58v13h-58Z" strokeWidth="2" fill="none"/>
        <path d="M483 133h62M499 188v8m-5 27v8m11-72v7m-2 109v-16" strokeWidth="5"/>
        <path d="M543 247h76v38h-76Z" fill="#e1ae6d"/>
        <path d="M535 251l20-20h53l17 20Z" fill="#873930"/>
        <path d="M580 251l23-21 17 21v34h-40Z" fill="#1b3049"/>
        <path d="M553 262h8v11h-8Zm15 0h8v11h-8Zm29-5h7v10h-7Z" fill="#ffcd56"/>
      </g>
      <path d="M514 116L-10 184v94l524-157Z" fill={paint('beam')}/>
      <path d="M515 117 0 185M515 120 0 274" fill="none" stroke="#ffe0a2" strokeWidth="1.2" opacity=".58"/>
      <circle cx="514" cy="118" r="49" fill={paint('glow')} opacity=".83"/>
      <circle cx="514" cy="118" r="7" fill="#fffad7"/>
      <path d="M472 274v-19m-14 28v-23m-17 29v-22m-14 25v-18m-2-1 49-18" fill="none" stroke="#19273c" strokeWidth="3"/>

      <path d="M760 239l-50 13-38-4-35 22-47 8-53-8-23 3-29-8-62 13-9 14-44 13-13 15-48 7-20 15-35 7-6 7 162 6 65 21 285-2Z" fill="#0e233a"/>
      <path d="M410 293l19-15 57-13-34 20-10-1-13 26-46 6ZM354 323l16-17 44-12-28 14-7 9Z" fill="#a45740"/>
      <path d="m453 291 45-19-19 34-32 19 14-26-19 6Zm-134 40 44-9-28 20-38 3Zm67-4 44-12-17 14-45 5Zm135-44 33-5-14 18-21 2Zm80 0 60-10-39 24-44 4Z" fill="#36435a"/>
      <path d="M216 366l78-5 38 4 100-10-19 6-88 8Zm-80 71 50-5 70 3-56 3ZM12 400l34-5 77 5-72-1Z" fill="#6593a3"/>
      <path d="M760 300l-44-13-57 17-21-3-38 21-72 7-16 14-47 7-25 16-70 8-24 24-67 11-27 28-61 8-31 25h600Z" fill="#0b192c"/>
      <path d="M248 440l39-33 66-11 38-24 54-8-45 21-24 28-54 1Zm161-42 17-18 55-28 52-9-56 24-21 21Zm125-56 51-19 55-18-8 16-68 23Z" fill="#23374b"/>
      <path d="M0 429l37-14 29 15 36 7 27 13 98 20H0ZM93 384l18-9 11 1 24 10Zm116 12 9-7 26 7Z" fill="#0e2037"/>
      <g color="#07182a">
        {[631, 666, 703, 758].map((x, i) => (
          <use key={x} href={'#' + id + '-pine'} transform={`translate(${x} ${351 - 8 * i}) scale(${0.83 + 0.48 * i})`}/>
        ))}
      </g>
      <rect width="760" height="470" filter={paint('grain')} opacity=".13" style={{ mixBlendMode: 'overlay' }}/>
    </svg>
  )
}
