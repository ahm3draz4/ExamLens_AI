import Link from "next/link";

export function Brand({ logo }: { logo?: string }) {
  return (
    <Link className="brand" href="/" aria-label="ExamLens AI home">
      {logo ? (
        <img src={logo} width={36} height={36} alt="" />
      ) : (
        <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#123f34" />
          <circle
            cx="18"
            cy="18"
            r="11"
            fill="none"
            stroke="#e2fa98"
            strokeWidth="3.5"
          />
          <path
            d="m26 26 7 7"
            stroke="#e2fa98"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M18 10Q19 17 26 18Q19 19 18 26Q17 19 10 18Q17 17 18 10"
            fill="#e2fa98"
          />
        </svg>
      )}
      ExamLens<span>AI</span>
    </Link>
  );
}

// Hand-built, decorative study illustration. No user data or model scores.
export function StudyArt() {
  return (
    <svg className="study-art" viewBox="0 0 570 500" aria-hidden="true">
      <defs>
        <pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse">
          <circle r="1.15" cx="3" cy="3" fill="#638974" opacity=".46" />
        </pattern>
        <filter id="paper" x="-40%" y="-40%" width="180%" height="200%">
          <feDropShadow
            dx="1"
            dy="9"
            stdDeviation="8"
            floodColor="#252c16"
            floodOpacity=".13"
          />
        </filter>
        <linearGradient id="glass" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop stopColor="#fcfff8" />
          <stop offset="1" stopColor="#ceefe2" />
        </linearGradient>
      </defs>
      <circle cx="300" cy="252" r="212" fill="#ecf2d7" />
      <circle cx="300" cy="252" r="211" fill="url(#dots)" />
      <g
        fill="none"
        stroke="#1e493d"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M28 274q-7 -52 36 -74t-2 27q-8 -43 35 -69m-4 18 6 -21 -22 1"
          strokeDasharray="5 6"
        />
        <g transform="rotate(10 300 248)" filter="url(#paper)">
          <rect
            x="156"
            y="72"
            width="282"
            height="344"
            rx="11"
            fill="#1a4d40"
          />
          <path d="M179 73v342" stroke="#67917d" />
          <path d="M438 255h22v48h-22z" fill="#fca884" />
          <path d="M438 310h22v36h-22z" fill="#dafa89" />
        </g>
        <g transform="rotate(-9 265 251)" filter="url(#paper)">
          <path d="M126 67H367L406 107V427H126Z" fill="#fff" />
          <path d="M118 56H359L398 96V416H118Z" fill="#fffef8" />
          <path d="M359 56V96H398Z" fill="#e5ebd9" />
          <g stroke="none" fill="#153e32">
            <text
              x="145"
              y="98"
              fontSize="11"
              fontWeight="750"
              letterSpacing="1.7"
            >
              COMPUTER SCIENCE
            </text>
            <text
              x="145"
              y="134"
              className="serif"
              fontSize="28"
              fontWeight="600"
            >
              Final Exam
            </text>
          </g>
          <path d="M145 151H370" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(146 ${177 + i * 56})`}>
              <text
                x="0"
                y="0"
                fontSize="13"
                stroke="none"
                fill="#1e493d"
                fontWeight="700"
              >
                0{i + 1}.
              </text>
              <path
                d="M30 -4h176 M30 9h132 M30 22h145"
                stroke="#a1b6ac"
                strokeWidth="4"
              />
            </g>
          ))}
          <path d="M140 165q-9 7 -2 18l25 2q15 -7 1 -21z" stroke="#e46b40" />
          <path d="M94 106l15 18 29 -36" strokeWidth="6" stroke="#de7134" />
          <path
            d="M345 338q-5 -11 -13 -2q-4 6 7 10l-4 10m-2 7v1"
            stroke="#e46b40"
            strokeWidth="3"
          />
        </g>
        <g transform="rotate(6 435 112)" filter="url(#paper)">
          <rect
            x="357"
            y="54"
            width="159"
            height="112"
            rx="15"
            fill="#e0f99a"
          />
          <text
            x="376"
            y="81"
            fontWeight="750"
            fontSize="14"
            fill="#153e32"
            stroke="none"
          >
            Topic frequency
          </text>
          {[18, 32, 24, 46, 35, 54].map((v, i) => (
            <rect
              key={i}
              x={376 + i * 21}
              y={150 - v}
              height={v}
              width="13"
              rx="3"
              fill={i === 5 ? "#ed875d" : "#236552"}
              strokeWidth="1.4"
            />
          ))}
        </g>
        <g filter="url(#paper)">
          <path d="M391 308L481 396" strokeWidth="25" />
          <path d="M418 335L490 407" strokeWidth="42" />
          <path d="M418 335L490 407" stroke="#fa996d" strokeWidth="35" />
          <path d="M423 329L494 400" stroke="#ffd6ac" strokeWidth="7" />
          <path d="M416 357l24 -24m-15 33 24 -24" />
          <circle cx="313" cy="247" r="100" fill="#15483c" />
          <circle
            cx="313"
            cy="247"
            r="88"
            fill="url(#glass)"
            stroke="#8cbdaa"
          />
          <g transform="rotate(-9 313 247)">
            <path
              d="M257 203h105m-119 15h105M245 279h134m-119 16h99"
              stroke="#b9cfc5"
              strokeWidth="6"
            />
            <path
              d="M234 232l157 -3 -3 33 -151 3z"
              stroke="none"
              fill="#dcf875"
            />
            <text
              x="313"
              y="254"
              textAnchor="middle"
              fontSize="21"
              fontWeight="700"
              fill="#173f34"
              stroke="none"
            >
              Binary search
            </text>
            <path d="M248 267q64 -4 129 -1" stroke="#e67b47" />
          </g>
          <path d="M239 212q15 -32 50 -43" stroke="white" strokeWidth="5" />
        </g>
        <g transform="rotate(5 142 384)" filter="url(#paper)">
          <rect x="38" y="350" width="196" height="68" rx="34" fill="#fffef8" />
          <circle cx="73" cy="384" r="23" fill="#f6a47a" stroke="none" />
          <rect x="68" y="371" width="10" height="19" rx="5" />
          <path d="M64 382a9 10 0 0 0 18 0m-9 10v5m-4 0h8" />
          {[5, 10, 19, 9, 27, 34, 20, 13, 17, 27, 12, 8, 20, 13, 6].map(
            (v, i) => (
              <path
                key={i}
                d={`M${111 + i * 7} ${384 - v / 2}v${v}`}
                strokeWidth="3.5"
              />
            ),
          )}
        </g>
        <path
          d="M68 53q3 25 24 27Q71 83 68 107Q65 83 44 80Q65 77 68 53Z"
          fill="#ffe08a"
        />
        <path
          d="M501 229q2 21 19 22Q502 254 501 273Q498 253 482 251Q499 249 501 229Z"
          fill="#dafa89"
        />
        <path d="M93 41v16m-8 -8h16m427 164v16m-8 -8h16M259 444q34 23 91 8" />
      </g>
    </svg>
  );
}
