import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from "motion/react"

const THINKING_LABELS = ["Thinking", "Analyzing", "Reasoning", "Generating"]

function LoadingAnimation() {

    const [labelIndex, setLabelIndex] = useState(0)
    const [seconds, setSeconds] = useState(0)

    useEffect(() => {
        const interval = setInterval(() => {
            setLabelIndex((prev) => (prev + 1) % THINKING_LABELS.length)
        }, 1800)
        const ticker = setInterval(() => setSeconds((s) => s + 1), 1000)
        return () => { clearInterval(interval); clearInterval(ticker) }
    }, [])

    const stepLabel = seconds < 3 ? "Sending" : seconds < 10 ? "Model working" : seconds < 25 ? "Generating" : "Large files can take a minute"

    const label = THINKING_LABELS[labelIndex]

    return (
        <div className='flex w-fit max-w-[85%] items-center gap-3 rounded-2xl border border-line bg-surface/80 px-3.5 py-2.5 shadow-[var(--shadow-card)] backdrop-blur'>
            <div className='relative w-9 h-9 flex items-center justify-center shrink-0'>
                {
                    [0, 0.45, 0.9].map((delay, i) => (
                        <motion.div
                            key={i}
                            className="absolute inset-0 rounded-full border border-brand/30"
                            initial={{ scale: 0.3, opacity: 0.55 }}
                            animate={{ scale: 1.7, opacity: 0 }}
                            transition={{
                                duration: 1.8,
                                repeat: Infinity,
                                delay,
                                ease: "easeOut",
                            }}

                        />
                    ))
                }

                <motion.span
                    className="w-2.5 h-2.5 rounded-full bg-brand shadow-[var(--shadow-brand)]"
                    animate={{ scale: [1, 1.25, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}


                />
            </div>
            <div className='flex overflow-hidden'>
                <AnimatePresence mode='wait'>
                    <motion.div
                        key={label}
                        className="flex"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                    >
                        {
                            label.split("").map((ch, i) => (
                                <motion.div
                                    key={i}
                                    className="text-[13px] font-medium tracking-wide text-ink-soft"
                                    animate={{ opacity: [0.3, 1, 0.3] }}
                                    transition={{
                                        duration: 1.4,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                        delay: i * 0.07,
                                    }}

                                >
                                    {ch}
                                </motion.div>
                            ))
                        }

                    </motion.div>
                </AnimatePresence>
            </div>
            <span className='text-[11px] text-ink-muted shrink-0'>{stepLabel} · {seconds}s</span>

        </div>
    )
}

export default LoadingAnimation
