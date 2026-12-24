import { motion, useReducedMotion } from 'motion/react'
import { Coins, KeyRound, ShieldCheck } from 'lucide-react'

const principles = [
  {
    num: '01',
    icon: KeyRound,
    title: 'Your keys, encrypted.',
    body: 'Connect your own model provider keys. They are encrypted before storage and can be replaced whenever you want.',
  },
  {
    num: '02',
    icon: Coins,
    title: 'Credits in plain sight.',
    body: 'See remaining credits, usage by provider, and every deduction in one panel.',
  },
  {
    num: '03',
    icon: ShieldCheck,
    title: 'Work that stays yours.',
    body: 'HTTP-only sessions, ownership checks on conversations, and expiring links for generated files.',
  },
]

export function TrustSection() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="section trust" id="privacy" aria-labelledby="trust-title">
      <div className="shell">
        <motion.div
          className="trust__head"
          initial={reduceMotion ? false : { opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="section-title" id="trust-title">
            Built for work you&apos;d rather keep.
          </h2>
          <p className="trust__lede">
            Bring your own model keys and see exactly where your credits go.
          </p>
        </motion.div>

        <motion.div
          className="trust__grid"
          initial={reduceMotion ? false : 'hidden'}
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        >
          {principles.map((item) => {
            const ItemIcon = item.icon
            return (
              <motion.article
                key={item.num}
                className="trust__item"
                variants={{
                  hidden: { opacity: 0, y: 24 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.58, ease: [0.16, 1, 0.3, 1] },
                  },
                }}
              >
                <div className="trust__item-top">
                  <span className="trust__num">{item.num}</span>
                  <span className="trust__icon" aria-hidden="true">
                    <ItemIcon size={19} strokeWidth={1.8} />
                  </span>
                </div>
                <h3 className="trust__item-title">{item.title}</h3>
                <p className="trust__item-body">{item.body}</p>
              </motion.article>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
