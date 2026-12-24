import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, MousePointer2 } from 'lucide-react'
import { agents, requestDeskAgent } from '../data/agents'

export function AgentIndex() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="section agents" id="agents" aria-labelledby="agents-title">
      <div className="shell">
        <motion.div
          className="agents__head"
          initial={reduceMotion ? false : { opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="section-title" id="agents-title">
            Six agents. One place to ask.
          </h2>
          <p className="agents__lede">
            No mode menu to learn. Say what you need and the router picks the specialist.
          </p>
        </motion.div>

        <motion.ol
          className="agent-index"
          initial={reduceMotion ? false : 'hidden'}
          whileInView="show"
          viewport={{ once: true, amount: 0.12 }}
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.055 } },
          }}
        >
          {agents.map((agent) => {
            const AgentIcon = agent.icon
            return (
              <motion.li
                key={agent.id}
                className="agent-row"
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.52, ease: [0.16, 1, 0.3, 1] },
                  },
                }}
              >
                <a
                  className="agent-row__link"
                  href="#agent-desk"
                  onClick={() => requestDeskAgent(agent.id)}
                  aria-label={`${agent.name}: ${agent.output}. Load a sample prompt in the agent desk.`}
                >
                  <span className="agent-row__sweep" aria-hidden="true" />
                  <span className="agent-row__num">{agent.index}</span>
                  <span className="agent-row__icon" aria-hidden="true">
                    <AgentIcon size={19} strokeWidth={1.8} />
                  </span>
                  <span className="agent-row__main">
                    <span className="agent-row__name">{agent.name}</span>
                    <span className="agent-row__role">{agent.role}</span>
                  </span>
                  <span className="agent-row__summary">{agent.summary}</span>
                  <span className="agent-row__output">{agent.output}</span>
                  <span className="agent-row__go" aria-hidden="true">
                    <ArrowUpRight size={17} strokeWidth={2} />
                  </span>
                </a>
              </motion.li>
            )
          })}
        </motion.ol>

        <p className="agents__footnote">
          <MousePointer2 size={13} strokeWidth={2} aria-hidden="true" />
          Pick any agent to load its sample prompt in the desk.
        </p>
      </div>
    </section>
  )
}
