const layers = [
  { label: 'Prompt', detail: 'What you ask' },
  { label: 'Sources', detail: 'Files and live web' },
  { label: 'Draft', detail: 'The right agent' },
  { label: 'Artifact', detail: 'Work you can use' },
]

function SlabMotif({ step }: { step: number }) {
  if (step === 0) {
    return (
      <>
        <path className="slab__motif" d="m111 69 9 7-9 7M130 71h58M130 85h88" />
        <path className="slab__motif slab__motif--accent" d="M206 85h12" />
      </>
    )
  }

  if (step === 1) {
    return (
      <>
        <path className="slab__motif" d="M126 84 154 66l36 14M154 66l20 24M190 80l42-16" />
        <circle className="slab__node" cx="126" cy="84" r="7" />
        <circle className="slab__node slab__node--accent" cx="154" cy="66" r="8" />
        <circle className="slab__node" cx="174" cy="90" r="7" />
        <circle className="slab__node" cx="232" cy="64" r="7" />
      </>
    )
  }

  if (step === 2) {
    return (
      <>
        <path className="slab__motif" d="M112 64h70M112 78h94M112 92h62" />
        <path className="slab__motif slab__motif--accent" d="m198 89 7 7 14-17" />
      </>
    )
  }

  return (
    <>
      <rect className="slab__motif" x="132" y="48" width="56" height="62" rx="7" />
      <path className="slab__motif" d="M164 48v17h24M146 82h28M146 94h19" />
      <circle className="slab__node slab__node--accent" cx="203" cy="104" r="12" />
      <path className="slab__check" d="m197 104 4 4 8-9" />
    </>
  )
}

export function ArtifactStackFigure({ activeStep }: { activeStep: number }) {
  return (
    <div className="artifact-stack" data-active={activeStep} aria-hidden="true">
      <div className="artifact-stack__plane" />

      <ol className="artifact-stack__labels">
        {layers.map((layer, index) => (
          <li
            key={layer.label}
            className="artifact-stack__label"
            data-step={index}
            data-state={index === activeStep ? 'active' : index < activeStep ? 'past' : 'future'}
          >
            <span className="artifact-stack__num">0{index + 1}</span>
            <span className="artifact-stack__name">{layer.label}</span>
            <span className="artifact-stack__detail">{layer.detail}</span>
          </li>
        ))}
      </ol>

      <div className="artifact-stack__slabs">
        {layers.map((layer, index) => (
          <div
            key={layer.label}
            className="slab-layer"
            data-step={index}
            data-state={index === activeStep ? 'active' : index < activeStep ? 'past' : 'future'}
          >
            <div className="slab-layer__inner">
              <svg viewBox="0 0 320 160" fill="none">
                <path className="slab__top" d="M160 18 292 74 160 130 28 74 160 18Z" />
                <path className="slab__side" d="M28 74v16l132 56v-16M292 74v16l-132 56M160 130v16" />
                <path className="slab__crease" d="M42 74 160 24l118 50" />
                <SlabMotif step={index} />
              </svg>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
