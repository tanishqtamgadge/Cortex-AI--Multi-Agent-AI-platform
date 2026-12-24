export function AgentRouterFigure() {
  return (
    <div className="router-figure" aria-hidden="true">
      <svg viewBox="0 0 420 330" fill="none">
        <g className="router-figure__layer router-figure__layer--far">
          <path className="rf-grid" d="M210 26 400 118 210 210 20 118 210 26Z" />
          <path className="rf-grid" d="M210 54 330 111 210 168 90 111 210 54Z" />
          <path className="rf-grid" d="M210 26v28M400 118v24M210 210v26M20 118v24" />
          <path className="rf-grid" d="M111 72 323 173M309 72 97 173" />
        </g>

        <g className="router-figure__layer router-figure__layer--routes">
          <path className="rf-route" d="M90 247 135 224 184 156" />
          <path className="rf-route" d="M174 112 102 68" />
          <path className="rf-route" d="M210 96 210 42" />
          <path className="rf-route rf-route--active" d="M244 112 318 68" />
          <path className="rf-route" d="M244 128 360 152" />
          <path className="rf-route" d="M224 150 298 216" />
          <path className="rf-route" d="M196 150 128 216" />
        </g>

        <g className="router-figure__layer router-figure__layer--pulse">
          <circle className="rf-pulse rf-pulse--one" cx="286" cy="89" r="3.5" />
          <circle className="rf-pulse rf-pulse--two" cx="242" cy="140" r="3" />
          <circle className="rf-pulse rf-pulse--three" cx="150" cy="218" r="2.8" />
        </g>

        <g className="router-figure__layer router-figure__layer--hub">
          <path className="rf-cube" d="M210 92 246 110v20l-36 18-36-18v-20l36-18Z" />
          <path className="rf-cube" d="m174 110 36 18 36-18M210 128v20" />
          <path className="rf-cube rf-cube--core" d="M210 105 227 113.5 210 122 193 113.5 210 105Z" />

          <path className="rf-node" d="M102 57 114 63 102 69 90 63 102 57Z" />
          <path className="rf-node" d="M210 32 222 38 210 44 198 38 210 32Z" />
          <path className="rf-node rf-node--active" d="M318 57 331 63 318 69 305 63 318 57Z" />
          <circle className="rf-node rf-node--ring" cx="318" cy="63" r="13" />
          <path className="rf-node" d="M360 143 372 149 360 155 348 149 360 143Z" />
          <path className="rf-node" d="M298 207 310 213 298 219 286 213 298 207Z" />
          <path className="rf-node" d="M128 207 140 213 128 219 116 213 128 207Z" />

          <path className="rf-input" d="M70 226 94 238v16L70 266 46 254v-16l24-12Z" />
          <path className="rf-input" d="m46 238 24 12 24-12M70 250v16" />

          <text className="rf-label" x="70" y="292" textAnchor="middle">your prompt</text>
          <text className="rf-label rf-label--active" x="318" y="46" textAnchor="middle">artifact</text>
        </g>
      </svg>
    </div>
  )
}
